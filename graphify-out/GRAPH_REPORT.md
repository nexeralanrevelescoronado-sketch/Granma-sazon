# Graph Report - granma-sazon  (2026-12-03)

## Corpus Check
- 188 files · ~353,801 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .css 2, .webmanifest 1)

## Summary
- 1894 nodes · 4933 edges · 106 communities (92 shown, 14 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 82 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `364bbf3b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cuenta/[[ruta]].js
- permisos.js
- datos.js
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- js/descargas.js
- provider.js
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
- avisos.test.mjs
- gen-logo.mjs
- build-biblia.py
- montar
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- ref_node_module
- Las 54 cartas
- vistas/juntos.js
- api/biblia.js
- Ejemplos: 2 buenos y 2 malos por tipo
- Contenido de Granma Sazón
- Biblia: arquitectura, versiones y derechos
- contenido.test.mjs
- sw.js
- Granma Sazón — instrucciones para Claude
- ref_node_fs
- [archivo].js
- cuenta.js
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 51 frases para grabar
- perfil.js
- pj
- u
- cotorreo.mjs
- qa-loteria-familia.mjs
- Recordatorio diario: cómo está armado
- u
- habla.js
- qa-loteria.mjs
- rondas.test.mjs
- vistas/fiesta.js
- creditos.js
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- vistas/pelicula.js
- vistas/loteria.js
- qa-primera-vez.mjs
- qa-loteria-cache.mjs
- oido-propio.js
- nat
- audio.js
- audio.test.mjs
- qa-fiesta.mjs
- Granma Sazón
- state.js
- loteria/[[ruta]].js
- montar
- qa-cocina.mjs
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- Créditos y procedencia de Granma Sazón
- Recetas por región, con su historia (fase 1, 27 nov)
- loteria.test.mjs
- qa-rondas.mjs
- consejos.mjs
- svgCocina
- granma.js
- Jugar juntos: patrimonio de juegos y convivencia
- qa-cocina-paginas.mjs
- juntos.test.mjs
- esc
- qa-juegos.mjs
- js/personajes.js
- pruebas.js
- musica.js
- glosario-faltan.mjs
- publicar-pages.mjs
- historia.mjs
- j
- estado
- loteria.test.mjs
- vistas/rondas.js
- guion-pdf.mjs
- escucha.js
- recetas.mjs
- audioDelToque
- sitio.mjs

## God Nodes (most connected - your core abstractions)
1. `u()` - 140 edges
2. `esc()` - 108 edges
3. `estado()` - 89 edges
4. `pj()` - 81 edges
5. `guardar()` - 78 edges
6. `nat()` - 75 edges
7. `jugar()` - 61 edges
8. `$$` - 58 edges
9. `Cambios frente al SPEC original` - 57 edges
10. `Las 54 cartas` - 55 edges

## Surprising Connections (you probably didn't know these)
- `Granma cocinando: una escena para cada paso de cada receta (dic 2026)` --references--> `accionDePaso()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/cocina.js
- `Premium de $50 MXN` --references--> `descargar()`  [INFERRED]
  docs/EXTENDER.md → js/descargas.js
- `La feria al atardecer: tercer lugar de la fiesta (dic 2026)` --references--> `fondoFeria()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/escenarios.js
- `Lugares de la fiesta` --references--> `fondoPatio()`  [INFERRED]
  docs/DERECHOS-Y-LICENCIAS.md → js/escenarios.js
- `El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026)` --references--> `armar()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/musica.js

## Import Cycles
- None detected.

## Communities (106 total, 14 thin omitted)

### Community 0 - "cuenta/[[ruta]].js"
Cohesion: 0.19
Nodes (18): atender(), cookie(), deB64u(), DIAS_SESION, EMISORES, hex(), json(), leerCookie() (+10 more)

### Community 1 - "permisos.js"
Cohesion: 0.10
Nodes (50): hilo(), logoVapor(), aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), versionInstalada(), vigilarActualizaciones() (+42 more)

### Community 2 - "datos.js"
Cohesion: 0.16
Nodes (21): botonWhatsApp(), cargarJSON(), CARGAS, consejos(), cotorreos(), historia(), memo, platicas() (+13 more)

### Community 3 - "build.mjs"
Cohesion: 0.08
Nodes (18): audioFiles, audios, bibliaFiles, esc(), hash, hashLot, historia2, historia3 (+10 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "js/descargas.js"
Cohesion: 0.12
Nodes (32): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), paquetes(), activos (+24 more)

### Community 7 - "provider.js"
Cohesion: 0.14
Nodes (14): BibleProvider, FLAGS, PROXY_URL, VERSIONES, versionPorId(), libros(), LocalPublicDomain, parsearReferencia() (+6 more)

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.13
Nodes (23): Granma cocinando: una escena para cada paso de cada receta (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), accionDePaso(), brazoD(), brazoI(), cuenco(), ESCENAS, f() (+15 more)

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
Nodes (10): ./js/cuenta.js, abrir(), { chromium }, D, errores, estado(), fallas, R (+2 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Cambios frente al SPEC original"
Cohesion: 0.05
Nodes (43): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026), Dominio propio: granmasazon.app (26 nov) (+35 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.13
Nodes (13): cuerpoBase(), A, ABUELO_ESTADOS, abueloCuerpo(), baston(), brazo(), C, GRANMA_ESTADOS (+5 more)

### Community 20 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 21 - "avisos.test.mjs"
Cohesion: 0.14
Nodes (23): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+15 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "montar"
Cohesion: 0.24
Nodes (19): convivencia(), siguienteNivel(), api(), montar(), celebrar(), crear(), detener(), empezarFamilia() (+11 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.09
Nodes (22): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+14 more)

### Community 28 - "ref_node_module"
Cohesion: 0.05
Nodes (29): ./assets/animaciones/index.js, errores, fallas, librosDistintos, RAIZ, srv, TIPOS, n() (+21 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "vistas/juntos.js"
Cohesion: 0.21
Nodes (19): agregar(), caja(), CLAVE, escribir(), igual(), leer(), letras(), limpiaApodo() (+11 more)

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
Cohesion: 0.10
Nodes (12): llena(), huellas(), RAIZ, VERSIONES_PD, consejos, cotorreos, historia, json() (+4 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "ref_node_fs"
Cohesion: 0.05
Nodes (39): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+31 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.25
Nodes (17): aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle(), paraLaCuenta() (+9 more)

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

### Community 45 - "perfil.js"
Cohesion: 0.15
Nodes (23): Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), sfx(), C, cargarImg(), generarConstancia(), micro(), pintarPalabras(), alternarVoz() (+15 more)

### Community 46 - "pj"
Cohesion: 0.15
Nodes (32): confetiMexicano(), historia2(), historia3(), BORRADO_MS, comillas(), ejerciciosDeCapitulo(), hablarPausado(), jugar() (+24 more)

### Community 47 - "u"
Cohesion: 0.15
Nodes (34): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), historiaDe(), historiaN(), historias(), mapaDe(), numeroDe(), recetas(), estrellasDe() (+26 more)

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
Cohesion: 0.12
Nodes (26): encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo(), promptInstalar (+18 more)

### Community 55 - "habla.js"
Cohesion: 0.05
Nodes (65): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR, iniciarAnimaciones() (+57 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.17
Nodes (17): hz(), compasesDe(), llano(), renglones(), revisar(), silabasDe(), textoDe(), APUESTA (+9 more)

### Community 58 - "vistas/fiesta.js"
Cohesion: 0.08
Nodes (57): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario() (+49 more)

### Community 59 - "creditos.js"
Cohesion: 0.13
Nodes (13): CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica, NOTAS, PROPIO (+5 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "vistas/pelicula.js"
Cohesion: 0.18
Nodes (33): sonidoActivo(), ACCIONES, vozActiva(), accionDe(), anterior(), cuadrosDe(), DESPEDIDA, duracionDe() (+25 more)

### Community 63 - "vistas/loteria.js"
Cohesion: 0.20
Nodes (22): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+14 more)

### Community 64 - "qa-primera-vez.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 65 - "qa-loteria-cache.mjs"
Cohesion: 0.22
Nodes (7): { chromium }, errores, estado, fallas, R, srv, T

### Community 66 - "oido-propio.js"
Cohesion: 0.22
Nodes (17): limpiar(), calificar(), cargarLibreria(), clave(), conTope(), distancia(), escucharPropio(), GRUPOS (+9 more)

### Community 67 - "nat"
Cohesion: 0.27
Nodes (12): coloquial(), juegosCalle(), nat(), tgt(), montar(), REGION, montar(), cuerpo() (+4 more)

### Community 68 - "audio.js"
Cohesion: 0.22
Nodes (12): cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), fundido(), leerVolumenes(), limitar(), ponerVolumen() (+4 more)

### Community 69 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 70 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "state.js"
Cohesion: 0.11
Nodes (26): red(), CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO, terminarEntrada(), main (+18 more)

### Community 73 - "loteria/[[ruta]].js"
Cohesion: 0.20
Nodes (18): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+10 more)

### Community 74 - "montar"
Cohesion: 0.24
Nodes (16): enlaceWhatsApp(), urlApp(), animar(), conNombre(), escoger(), hayPartida(), punteros(), sortear() (+8 more)

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.14
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 79 - "Créditos y procedencia de Granma Sazón"
Cohesion: 0.29
Nodes (6): Créditos y procedencia de Granma Sazón, De terceros, Música y sonido, Notas, Personajes y dibujos, Textos y juegos

### Community 81 - "loteria.test.mjs"
Cohesion: 0.23
Nodes (14): loteria(), armarPartida(), azar(), barajar(), cartaEn(), casillasDe(), cumple(), GRACIA (+6 more)

### Community 82 - "qa-rondas.mjs"
Cohesion: 0.15
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 84 - "svgCocina"
Cohesion: 0.29
Nodes (9): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+1 more)

### Community 85 - "granma.js"
Cohesion: 0.14
Nodes (9): CARAS, ceja(), cejas(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO, lentes (+1 more)

### Community 86 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.18
Nodes (10): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 3: rondas (`#/rondas`), Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1) (+2 more)

### Community 87 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 88 - "juntos.test.mjs"
Cohesion: 0.14
Nodes (8): APUESTA, CULPA, D, FEO, GASTO, lista(), R, textos

### Community 89 - "esc"
Cohesion: 0.17
Nodes (41): confeti(), lluviaTortillas(), hablar(), texto(), vibrar(), fiesta(), porra(), porraHTML() (+33 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "js/personajes.js"
Cohesion: 0.33
Nodes (5): ALT, ANTIGUOS, ESTADOS, estadoValido(), rutaPj()

### Community 92 - "pruebas.js"
Cohesion: 0.43
Nodes (6): armarPrueba(), distintos(), NOTA_MINIMA, repartir(), tamanoPrueba(), TXT

### Community 93 - "musica.js"
Cohesion: 0.22
Nodes (11): Jarabe Tapatío y motor por secciones, ACORDES, armar(), leer(), MAESTRO, pico(), seccionesDe(), SEMI (+3 more)

### Community 94 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 95 - "publicar-pages.mjs"
Cohesion: 0.18
Nodes (10): andar(), DIST, fuera, grandes, INCLUIR, lista, MODELOS, PEDAZO (+2 more)

### Community 97 - "j"
Cohesion: 0.40
Nodes (6): capas(), fuente(), glos(), j(), paquetes, peso()

### Community 98 - "estado"
Cohesion: 0.36
Nodes (11): versionesDe(), getPassage(), estado(), resaltar(), leerPref(), montar(), columna(), pintar() (+3 more)

### Community 99 - "loteria.test.mjs"
Cohesion: 0.25
Nodes (3): ORIGEN, VIDA_MS, R

### Community 100 - "vistas/rondas.js"
Cohesion: 0.46
Nodes (7): rondas(), tonadaDe(), cuerpo(), letra(), lista(), montar(), otroIdioma()

### Community 101 - "guion-pdf.mjs"
Cohesion: 0.33
Nodes (5): {chromium}, DOCS, esc(), fmt(), md

### Community 102 - "escucha.js"
Cohesion: 0.50
Nodes (4): armarEscucha(), material(), MODOS, TXT

## Knowledge Gaps
- **5 isolated node(s):** `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 888 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `Granma Sazón`, `gen-personajes.mjs`, `audioDelToque`, `Recordatorio diario con servidor propio (26 nov)`, `Cuentos de Granma (27 nov)`, `perfil.js`, `u`, `Recetas por región, con su historia (fase 1, 27 nov)`, `Voz de los abuelos`, `svgCocina`, `habla.js`, `vistas/fiesta.js`, `musica.js`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **What connects `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `permisos.js` be split into smaller, more focused modules?**
  _Cohesion score 0.0955837870538415 - nodes in this community are weakly interconnected._
- **Why does `u()` connect `u` to `permisos.js`, `datos.js`, `js/descargas.js`, `Cambios frente al SPEC original`, `montar`, `vistas/juntos.js`, `cuenta.js`, `perfil.js`, `pj`, `u`, `habla.js`, `vistas/fiesta.js`, `vistas/pelicula.js`, `vistas/loteria.js`, `nat`, `state.js`, `montar`, `loteria.test.mjs`, `esc`, `estado`, `vistas/rondas.js`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `build.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.08307692307692308 - nodes in this community are weakly interconnected._
- **Why does `fondoPatio()` connect `vistas/fiesta.js` to `Derechos y licencias de Granma Sazón`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `validar.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._