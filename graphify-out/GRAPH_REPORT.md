# Graph Report - granma-sazon  (2026-12-10)

## Corpus Check
- 295 files · ~786,849 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .css 5, (none) 3, .webmanifest 1)

## Summary
- 3441 nodes · 9371 edges · 152 communities (138 shown, 14 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 336 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e895305d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- avisos.test.mjs
- unir
- escrituras.js
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- u
- provider.js
- gen-personajes.mjs
- publicar.yml
- hablar
- .claude/CLAUDE.md
- mapa-escrituras.mjs
- qa-animaciones.mjs
- scripts
- qa-juntos.mjs
- qa-hablar-glosario.mjs
- Cambios frente al SPEC original
- qa-pruebas.mjs
- contenido.test.mjs
- montarUI
- mallas.js
- gen-logo.mjs
- build-biblia.py
- escena.js
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- juntos.test.mjs
- Las 54 cartas
- vistas/juntos.js
- api/biblia.js
- Ejemplos: 2 buenos y 2 malos por tipo
- Contenido de Granma Sazón
- Biblia: arquitectura, versiones y derechos
- ejercicios.js
- sw.js
- Granma Sazón — instrucciones para Claude
- ref_node_module
- [archivo].js
- cuenta.js
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 51 frases para grabar
- onboarding.js
- permisos.js
- qa-historia1.mjs
- montarPlano
- qa-regiones.mjs
- Recordatorio diario: cómo está armado
- escrituras.test.mjs
- qa-paquete-viejo.mjs
- qa-loteria.mjs
- rondas.test.mjs
- ../js/state.js?pestanaB
- datos.js
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- mates.js
- svgCocina
- actualizar.js
- qa-fiesta.mjs
- qa-loteria-familia.mjs
- mundo.js
- camino/ui.js
- camino-destinos-datos.test.mjs
- contenido.test.mjs
- Granma Sazón
- receta.js
- qa-escrituras.mjs
- audio.test.mjs
- qa-cocina.mjs
- ref_node_fs
- montarEscena
- plano.js
- Créditos y procedencia de Granma Sazón
- crearRenderer
- qa-camino.mjs
- qa-rondas.mjs
- recordatorios.js
- camino-juego.test.mjs
- glosario-faltan.mjs
- crearCamara
- validar-pueblos.mjs
- qa-offline.mjs
- js/mipersonaje.js
- qa-juegos.mjs
- vistas/fiesta.js
- validar-camino.mjs
- preguntas.js
- qa-oido-propio.mjs
- js/personajes.js
- qa-camino-pueblos.mjs
- camino-camara.test.mjs
- verificar-originales.mjs
- SPEC · El camino por México (mapa 3D jugable)
- crearJuego
- destinos.js
- camino-preguntas.test.mjs
- camino-mundo.test.mjs
- ref_node_module
- vistas/pelicula.js
- estado
- 4. Contratos de los módulos
- mezcla.js
- index.js
- unir
- Fiesta con mariachi: música, instrumentos y bailes
- voz.js
- Fiesta con mariachi: música, instrumentos y bailes
- ref_node_fs
- contenido.test.mjs
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- camino-persistencia.test.mjs
- vozActiva
- Jugar juntos: patrimonio de juegos y convivencia
- ciudad.js
- escrituras.js
- manejo/escena.js
- ref_node_assert
- transformar
- vistas/loteria.js
- fisica.js
- audio.js
- manejo/reglas.js
- pj
- habla.js
- SPEC — Manejar por México (parte A: manejo, cámara y ciudad de prueba)
- controles.js
- publicar-pages.mjs
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- qa-rendimiento-360.mjs
- qa-actualizar.mjs
- juegos-calle.test.mjs
- animaciones/fiesta.js
- cotorreo.mjs
- Cómo extender la app (estructura lista para crecer)
- vistas/rondas.js
- camino-reto.test.mjs
- j
- historia.mjs
- consejos.mjs
- recetas.mjs
- sitio.mjs

## God Nodes (most connected - your core abstractions)
1. `u()` - 216 edges
2. `esc()` - 155 edges
3. `../js/state.js?pestanaB` - 107 edges
4. `montarUI()` - 93 edges
5. `estado()` - 93 edges
6. `pj()` - 89 edges
7. `nat()` - 85 edges
8. `guardar()` - 83 edges
9. `unir()` - 82 edges
10. `Cambios frente al SPEC original` - 80 edges

## Surprising Connections (you probably didn't know these)
- `El Camino de las Escrituras: la Biblia entera sobre su mapa (dic 2026)` --references--> `crearCamara()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/camino/camara.js
- `4.4 `render.js` (A2) — renderer WebGL propio` --references--> `dibujar()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/render.js
- `Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)` --references--> `recetas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `Premium de $50 MXN` --references--> `descargar()`  [INFERRED]
  docs/EXTENDER.md → js/descargas.js
- `4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego)` --references--> `svgPersonaje()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/mipersonaje.js

## Import Cycles
- None detected.

## Communities (152 total, 14 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "unir"
Cohesion: 0.08
Nodes (53): Giroscopio de «Mirar alrededor»: de pie, reclinado y acostado (dic 2026), validar(), abanico(), arbusto(), armarMirador(), azar(), barandal(), BARRANCA (+45 more)

### Community 2 - "escrituras.js"
Cohesion: 0.12
Nodes (30): arbol(), arco(), ave(), bola(), cajaDe(), casa(), disco(), dosAguas() (+22 more)

### Community 3 - "build.mjs"
Cohesion: 0.08
Nodes (19): audioFiles, audios, bibliaFiles, esc(), hash, hashLot, historia2, historia3 (+11 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "u"
Cohesion: 0.09
Nodes (73): vistaSinDescargar(), VERSIONES, getPassage(), bilHTML(), CHIP(), estrellasHTML(), fechaCorta(), abrirAyuda() (+65 more)

### Community 7 - "provider.js"
Cohesion: 0.14
Nodes (14): BibleProvider, FLAGS, PROXY_URL, versionesDe(), versionPorId(), libros(), LocalPublicDomain, parsearReferencia() (+6 more)

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.13
Nodes (23): Granma cocinando: una escena para cada paso de cada receta (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), accionDePaso(), brazoD(), brazoI(), cuenco(), ESCENAS, f() (+15 more)

### Community 9 - "publicar.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, jobs, publicar, name, on, push (+12 more)

### Community 10 - "hablar"
Cohesion: 0.24
Nodes (15): hablar(), anotar(), buscar(), cargar(), cargarBiblico(), cerrarGlosa(), iniciarGlosario(), mostrar() (+7 more)

### Community 12 - "mapa-escrituras.mjs"
Cohesion: 0.08
Nodes (18): aMar, arcos, aristas, aTierra, CAJA, campo, COLS, FILAS (+10 more)

### Community 13 - "qa-animaciones.mjs"
Cohesion: 0.11
Nodes (14): ejs, errores, fallas, hist, malas, nom, pal, PERMITIDAS (+6 more)

### Community 14 - "scripts"
Cohesion: 0.09
Nodes (21): description, engines, node, name, private, scripts, biblia, build (+13 more)

### Community 15 - "qa-juntos.mjs"
Cohesion: 0.11
Nodes (10): ./js/cuenta.js, abrir(), { chromium }, D, errores, estado(), fallas, R (+2 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Cambios frente al SPEC original"
Cohesion: 0.03
Nodes (61): 16 playas nuevas en la vista 360 (dic 2026), Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Banco de rendimiento de la vista 360 y del mapa (dic 2026), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov) (+53 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "montarUI"
Cohesion: 0.11
Nodes (53): infoDe(), montarUI(), abrirDestinos(), abrirHoja(), abrirMirador(), abrirPostal(), abrirViaje(), aceptarViaje() (+45 more)

### Community 21 - "mallas.js"
Cohesion: 0.11
Nodes (38): Acum, aRGB(), armar(), cinta(), color, conteos(), cuad(), dim() (+30 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "escena.js"
Cohesion: 0.09
Nodes (39): proyectarConMatriz(), etiquetasPueblos(), lugarEnPantalla(), clamp(), ahora(), ANCHOS, BANCA, COLOR_ORO (+31 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.14
Nodes (13): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+5 more)

### Community 28 - "juntos.test.mjs"
Cohesion: 0.13
Nodes (13): CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica, NOTAS, PROPIO (+5 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "vistas/juntos.js"
Cohesion: 0.10
Nodes (42): enlaceWhatsApp(), urlApp(), animar(), agregar(), caja(), CLAVE, conNombre(), escoger() (+34 more)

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
Cohesion: 0.10
Nodes (51): Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), BORRADO_MS, comillas(), ejerciciosDeCapitulo(), hablarPausado(), jugar(), borrarLuego(), delegado() (+43 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.20
Nodes (9): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: si es de internet o de IA, se avisa que puede tener errores, Regla permanente: todo va en granmasazon.app (+1 more)

### Community 38 - "ref_node_module"
Cohesion: 0.07
Nodes (20): errores, fallas, librosDistintos, RAIZ, srv, TIPOS, errores, estado (+12 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.27
Nodes (16): aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle(), paraLaCuenta() (+8 more)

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

### Community 45 - "onboarding.js"
Cohesion: 0.20
Nodes (18): hilo(), logoVapor(), AVISO(), avisoHTML(), falta(), lista(), RESPONSABLE, resumen() (+10 more)

### Community 46 - "permisos.js"
Cohesion: 0.16
Nodes (30): instalar(), paquetes(), activos, alProgreso(), bajarArchivo(), borrar(), bus, descargar() (+22 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.10
Nodes (44): ajustarZonasTactiles(), anclarZoom(), bonito(), clamp(), escalaAjustada(), escalaSeguir(), fin(), limitarCentro() (+36 more)

### Community 49 - "qa-regiones.mjs"
Cohesion: 0.17
Nodes (10): CAPT, { chromium }, errores, estado, fallas, grupos, R, reg (+2 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "escrituras.test.mjs"
Cohesion: 0.08
Nodes (45): lerp(), aGeo(), aMundo(), ANCHO, CAJA, FALLA, FONDO, kmEntre() (+37 more)

### Community 55 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.10
Nodes (38): Etapa 4 descartada y melodías de las rondas afinadas (dic 2026), Jarabe Tapatío y motor por secciones, ACORDES, armar(), hz(), leer(), MAESTRO, notasDelAcorde() (+30 more)

### Community 58 - "../js/state.js?pestanaB"
Cohesion: 0.09
Nodes (42): CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO, botonWhatsApp(), consejos(), avisar() (+34 more)

### Community 59 - "datos.js"
Cohesion: 0.09
Nodes (38): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), camino(), cargarJSON(), CARGAS, coloquial(), cotorreos(), historia() (+30 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "mates.js"
Cohesion: 0.13
Nodes (14): D_NUBES, puntoEnAnillo(), m4, suave(), v3, clamp(), crearGobernador(), crearRitmo() (+6 more)

### Community 63 - "svgCocina"
Cohesion: 0.21
Nodes (12): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+4 more)

### Community 64 - "actualizar.js"
Cohesion: 0.57
Nodes (6): aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), vigilarActualizaciones()

### Community 65 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 66 - "qa-loteria-familia.mjs"
Cohesion: 0.05
Nodes (51): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+43 more)

### Community 67 - "mundo.js"
Cohesion: 0.06
Nodes (41): 10. «Mirar alrededor»: vista 360 dibujada y km en línea recta (pedido del dueño, dic 2026), emblemaDe(), ambienteDe(), azar(), celdaDe(), CLAVES, componentes(), crearMundo() (+33 more)

### Community 68 - "camino/ui.js"
Cohesion: 0.07
Nodes (55): cercanos(), coordOk(), puntoCardinal(), ROSA, rumboEntre(), ahoraMs(), alternarInteres(), ANCHO_LATERAL (+47 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.09
Nodes (34): ALCOHOL, ALCOHOL_EXACTO, ARCHIVO_DESTINOS, CAMPOS, cargarContexto(), coma(), DIST_MIN_MAPA, dosDecimales() (+26 more)

### Community 70 - "contenido.test.mjs"
Cohesion: 0.13
Nodes (8): consejos, cotorreos, historia, json(), leer(), PROHIBIDAS, RAIZ, recetas

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "receta.js"
Cohesion: 0.19
Nodes (22): alternar(), avisosDisponibles(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar(), timers (+14 more)

### Community 73 - "qa-escrituras.mjs"
Cohesion: 0.11
Nodes (13): abrir(), CAPT, cerrar(), { chromium }, dormir(), errores, estadoBase(), fallas (+5 more)

### Community 74 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.10
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 76 - "ref_node_fs"
Cohesion: 0.04
Nodes (46): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+38 more)

### Community 77 - "montarEscena"
Cohesion: 0.10
Nodes (30): ahora(), bonito(), difAng(), fin(), matEsc(), matPose(), montarEscena(), abrirGrupo() (+22 more)

### Community 78 - "plano.js"
Cohesion: 0.12
Nodes (24): ANCHO, anilloAPath(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO, crearMiniMapa(), crearRepartidor(), ESCALA (+16 more)

### Community 79 - "Créditos y procedencia de Granma Sazón"
Cohesion: 0.29
Nodes (6): Créditos y procedencia de Granma Sazón, De terceros, Música y sonido, Notas, Personajes y dibujos, Textos y juegos

### Community 80 - "crearRenderer"
Cohesion: 0.10
Nodes (44): ahora(), BYTES_VERTICE, crearRenderer(), alContextoPerdido(), alContextoRecuperado(), aplicarTamano(), atributosMalla(), calidad() (+36 more)

### Community 81 - "qa-camino.mjs"
Cohesion: 0.07
Nodes (17): abrir(), avisos, CAPT, cerrarHoja(), { chromium }, dormir(), errores, estadoBase() (+9 more)

### Community 82 - "qa-rondas.mjs"
Cohesion: 0.15
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 83 - "recordatorios.js"
Cohesion: 0.17
Nodes (29): versionInstalada(), notificar(), esPersistente(), conectarPermisos(), pintar(), esIOS(), faltaAlgo(), instalada() (+21 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (24): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), RADIO_AVISO, RADIO_PARADA, textos() (+16 more)

### Community 85 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 86 - "crearCamara"
Cohesion: 0.13
Nodes (33): ahora(), crearCamara(), acercarMapa(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar() (+25 more)

### Community 87 - "validar-pueblos.mjs"
Cohesion: 0.13
Nodes (19): 4.7 `mundo.js` (A3), crearProyector(), E, estadoEn(), m(), t(), CAMPOS, MAX_PUEBLOS (+11 more)

### Community 88 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 89 - "js/mipersonaje.js"
Cohesion: 0.16
Nodes (24): alcanza(), arco(), bandolon(), CUERPOS, flor(), guitarra(), guitarron(), K (+16 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.17
Nodes (26): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario() (+18 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.10
Nodes (28): Reto de la vista 360 (dic 2026), 11. Pueblos ligeros: muchos pueblos y playas en el mapa (pedido del dueño, dic 2026), ALCANCES, ALCOHOL, armarCamino(), bil(), cargarContexto(), ESCENAS_MIRADOR (+20 more)

### Community 93 - "preguntas.js"
Cohesion: 0.16
Nodes (31): 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, crearAzar(), mezclarCon(), semillaNum(), algunoParecido(), armarComer(), armarMision(), armarOpciones() (+23 more)

### Community 94 - "qa-oido-propio.mjs"
Cohesion: 0.09
Nodes (16): ./js/oido-propio.js, CAPT, { chromium }, ejs, errores, estado, fallas, hastaHablar() (+8 more)

### Community 95 - "js/personajes.js"
Cohesion: 0.17
Nodes (9): terminarEntrada(), main, pantalla(), resumen(), ALT, ANTIGUOS, ESTADOS, estadoValido() (+1 more)

### Community 96 - "qa-camino-pueblos.mjs"
Cohesion: 0.15
Nodes (9): CAPT, { chromium }, fallas, GL, mundo, R, say, srv (+1 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.12
Nodes (16): armar(), DIST_MAX, DIST_MIN, factorAspecto(), FOV_BASE, matrizVista(), MODOS, PITCH_MAX (+8 more)

### Community 98 - "verificar-originales.mjs"
Cohesion: 0.14
Nodes (26): comprobar(), consHe(), esNT(), FINALES, formaEnAT(), griegoNT(), _he, hebreo() (+18 more)

### Community 99 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.11
Nodes (18): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 5. Juego: reglas, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), 8.1 Qué se agrega (+10 more)

### Community 100 - "crearJuego"
Cohesion: 0.14
Nodes (25): 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+17 more)

### Community 101 - "destinos.js"
Cohesion: 0.18
Nodes (22): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), distanciaKm(), esParada(), ESTADOS_POR_ZONA (+14 more)

### Community 102 - "camino-preguntas.test.mjs"
Cohesion: 0.16
Nodes (13): normalizarTexto(), CDM, GDL, LAP, MAZ, palabras4(), PES, R (+5 more)

### Community 103 - "camino-mundo.test.mjs"
Cohesion: 0.08
Nodes (31): EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, accesorio(), ACCESORIOS, ALTURA, colorPiel() (+23 more)

### Community 104 - "ref_node_module"
Cohesion: 0.07
Nodes (21): {chromium}, DOCS, esc(), fmt(), md, { chromium }, errores, fallas (+13 more)

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.26
Nodes (18): ACCIONES, anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal(), lugar(), lugarDe() (+10 more)

### Community 106 - "estado"
Cohesion: 0.11
Nodes (33): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+25 more)

### Community 107 - "4. Contratos de los módulos"
Cohesion: 0.13
Nodes (16): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.14 `vistas/camino.js` (A4b), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1), 4.4 `render.js` (A2) — renderer WebGL propio (+8 more)

### Community 108 - "mezcla.js"
Cohesion: 0.33
Nodes (14): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num(), pad() (+6 more)

### Community 109 - "index.js"
Cohesion: 0.17
Nodes (21): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+13 more)

### Community 110 - "unir"
Cohesion: 0.18
Nodes (44): Faro del Comercio y Cristo de las Noas con más detalle (dic 2026), caja(), cilindro(), unir(), angel(), arbolito(), arbolTule(), arcoCabo() (+36 more)

### Community 111 - "Fiesta con mariachi: música, instrumentos y bailes"
Cohesion: 0.34
Nodes (14): aAltura(), azar(), frondoso(), hojaPalma(), matorral(), nivel(), palma(), pino() (+6 more)

### Community 112 - "voz.js"
Cohesion: 0.16
Nodes (22): La película de Granma: arreglos de la revisión independiente (dic 2026), La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decir(), decirPreferido() (+14 more)

### Community 113 - "Fiesta con mariachi: música, instrumentos y bailes"
Cohesion: 0.18
Nodes (11): Etapa 3: rondas (dic 2026), Fiesta con mariachi: música, instrumentos y bailes, Granma y su cocina, Jarabe Tapatío (tramo A, en 6/8), Juegos de la calle (dic 2026, etapa 2), Jugar juntos (dic 2026), La voz grabada de Granma (en preparación), Lo que viene con los juegos y las rondas (decidido, todavía sin hacer) (+3 more)

### Community 114 - "ref_node_fs"
Cohesion: 0.11
Nodes (14): ROPAS, ./assets/animaciones/index.js, { chromium }, errores, fallas, R, srv, T (+6 more)

### Community 115 - "contenido.test.mjs"
Cohesion: 0.22
Nodes (17): limpiar(), calificar(), cargarLibreria(), clave(), conTope(), distancia(), escucharPropio(), GRUPOS (+9 more)

### Community 116 - "Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)"
Cohesion: 0.67
Nodes (3): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

### Community 117 - "camino-persistencia.test.mjs"
Cohesion: 0.14
Nodes (9): MISIONES, datos, IDS, juegoDe(), mem, mundo, oyentes, puts (+1 more)

### Community 118 - "vozActiva"
Cohesion: 0.36
Nodes (15): vozActiva(), accionDe(), montar(), ajusta(), arranca(), avanza(), capa(), ir() (+7 more)

### Community 119 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.20
Nodes (9): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1) (+1 more)

### Community 120 - "ciudad.js"
Cohesion: 0.12
Nodes (24): arcoL(), C, c01(), cajaL(), Cons, crearCiudad(), crearRng(), cuadL() (+16 more)

### Community 121 - "escrituras.js"
Cohesion: 0.13
Nodes (28): escrituras(), mapaEscrituras(), colocarLugares(), KM_POR_UNIDAD, armarPlan(), capitulosDe(), diaDe(), guardarAvance() (+20 more)

### Community 122 - "manejo/escena.js"
Cohesion: 0.14
Nodes (24): mallaSombra(), alejarDeCajas(), crearCamaraManejo(), difAng(), fin(), FOV_EXTRA, FOV_PRIMERA, FOV_TERCERA (+16 more)

### Community 123 - "ref_node_assert"
Cohesion: 0.13
Nodes (11): Recetas por región, con su historia (fase 1, 27 nov), Revisión de riesgos de las historias (27 nov), CICLO, enFrases(), oirHistoria(), textoHistoria(), huella(), leer() (+3 more)

### Community 124 - "transformar"
Cohesion: 0.15
Nodes (15): 1. Reglas duras (las del repo), reconstruirEmblemas(), transformar(), marcaDeMar(), subirVehiculo(), c01(), COLORES, Cons (+7 more)

### Community 125 - "vistas/loteria.js"
Cohesion: 0.20
Nodes (25): convivencia(), vibrar(), cartaEn(), siguienteNivel(), yaSalio(), mmss(), api(), montar() (+17 more)

### Community 126 - "fisica.js"
Cohesion: 0.19
Nodes (17): cajaOk(), chocarUnaVez(), circulos(), crearEstado(), dentro(), kmh(), limpiar(), MARCHAS (+9 more)

### Community 127 - "audio.js"
Cohesion: 0.19
Nodes (14): cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), fundido(), sfx(), soltar(), sonidoActivo() (+6 more)

### Community 128 - "manejo/reglas.js"
Cohesion: 0.26
Nodes (14): clamp(), colorSemaforo(), crearArbitro(), evento(), limiteEn(), resumen(), revisar(), cruzaLinea() (+6 more)

### Community 129 - "pj"
Cohesion: 0.16
Nodes (41): confeti(), confetiMexicano(), lluviaTortillas(), historiaDe(), platicas(), fiesta(), porra(), porraHTML() (+33 more)

### Community 132 - "habla.js"
Cohesion: 0.23
Nodes (13): cola, dividir(), escribir(), esperarTurno(), faltaParaHablar(), GESTO, hablar(), nodosDeTexto() (+5 more)

### Community 133 - "SPEC — Manejar por México (parte A: manejo, cámara y ciudad de prueba)"
Cohesion: 0.18
Nodes (10): 2. Convenciones (todas las piezas), 3. Archivos y quién los escribe, 4.1 `fisica.js`, 4.2 `reglas.js`, 4.3 `ciudad.js`, 4.4 `vehiculos.js`, 4. Contratos, 5. Escena y vista (principal) (+2 more)

### Community 134 - "controles.js"
Cohesion: 0.36
Nodes (10): crearControles(), destruir(), leer(), mando(), soltar(), fin(), giroDeArrastre(), lim() (+2 more)

### Community 135 - "publicar-pages.mjs"
Cohesion: 0.18
Nodes (10): andar(), DIST, fuera, grandes, INCLUIR, lista, MODELOS, PEDAZO (+2 more)

### Community 139 - "qa-rendimiento-360.mjs"
Cohesion: 0.18
Nodes (9): camino, estado, filas, lib, mal, ok, RAIZ, srv (+1 more)

### Community 140 - "qa-actualizar.mjs"
Cohesion: 0.22
Nodes (8): errores, estado, fallas, ok(), R, srv, TIPOS, version()

### Community 141 - "juegos-calle.test.mjs"
Cohesion: 0.20
Nodes (7): APUESTA, CULPA, D, FEO, IDS, R, textos

### Community 142 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 143 - "cotorreo.mjs"
Cohesion: 0.33
Nodes (6): cotorreos, lista, P(), QQ, QR, T()

### Community 144 - "Cómo extender la app (estructura lista para crecer)"
Cohesion: 0.33
Nodes (5): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios

### Community 145 - "vistas/rondas.js"
Cohesion: 0.19
Nodes (18): Etapa 3: rondas (`#/rondas`), Probar en local, rondas(), boton(), pivote(), puntada(), rizo(), svgRemendin() (+10 more)

### Community 146 - "camino-reto.test.mjs"
Cohesion: 0.33
Nodes (5): MONUMENTO_DE, RETO_INFO, camino, fuente, ids

### Community 147 - "j"
Cohesion: 0.47
Nodes (6): capas(), fuente(), glos(), j(), paquetes, peso()

## Knowledge Gaps
- **5 isolated node(s):** `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1370 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `pj`, `habla.js`, `hablar`, `vistas/rondas.js`, `montarUI`, `escena.js`, `vistas/juntos.js`, `ejercicios.js`, `cuenta.js`, `onboarding.js`, `permisos.js`, `montarPlano`, `../js/state.js?pestanaB`, `datos.js`, `mates.js`, `actualizar.js`, `camino/ui.js`, `receta.js`, `montarEscena`, `plano.js`, `recordatorios.js`, `vistas/fiesta.js`, `js/personajes.js`, `vistas/pelicula.js`, `estado`, `vozActiva`, `escrituras.js`, `vistas/loteria.js`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `montarUI()` (e.g. with `abrirViaje()` and `actualizar()`) actually correct?**
  _`montarUI()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `../js/state.js?pestanaB` connect `../js/state.js?pestanaB` to `pj`, `habla.js`, `u`, `hablar`, `vistas/rondas.js`, `camino-reto.test.mjs`, `escena.js`, `vistas/juntos.js`, `ejercicios.js`, `cuenta.js`, `onboarding.js`, `permisos.js`, `datos.js`, `mates.js`, `actualizar.js`, `camino/ui.js`, `contenido.test.mjs`, `receta.js`, `audio.test.mjs`, `plano.js`, `recordatorios.js`, `vistas/fiesta.js`, `js/personajes.js`, `vistas/pelicula.js`, `estado`, `mezcla.js`, `camino-persistencia.test.mjs`, `escrituras.js`, `vistas/loteria.js`, `audio.js`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Should `unir` be split into smaller, more focused modules?**
  _Cohesion score 0.08395989974937343 - nodes in this community are weakly interconnected._
- **Why does `montarEscena()` connect `montarEscena` to `u`, `unir`, `montarPlano`, `crearRenderer`, `mallas.js`, `crearCamara`, `escena.js`, `manejo/escena.js`, `datos.js`, `transformar`, `mates.js`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._