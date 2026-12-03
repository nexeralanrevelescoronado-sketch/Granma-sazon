# Graph Report - granma-sazon  (2026-12-03)

## Corpus Check
- 244 files · ~580,647 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 3, .css 3, .webmanifest 1)

## Summary
- 2782 nodes · 7341 edges · 126 communities (117 shown, 9 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 223 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bd7b2537`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cuenta/[[ruta]].js
- permisos.js
- js/descargas.js
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- loteria/[[ruta]].js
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
- ui.js
- mallas.js
- gen-logo.mjs
- build-biblia.py
- audio.js
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- ref_node_module
- Las 54 cartas
- index.js
- api/biblia.js
- Ejemplos: 2 buenos y 2 malos por tipo
- Contenido de Granma Sazón
- Biblia: arquitectura, versiones y derechos
- ejercicios.js
- sw.js
- Granma Sazón — instrucciones para Claude
- montar
- [archivo].js
- cuenta.js
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 51 frases para grabar
- ../js/state.js?pestanaB
- datos.js
- qa-historia1.mjs
- montarPlano
- qa-loteria-familia.mjs
- Recordatorio diario: cómo está armado
- vistas/rondas.js
- js/personajes.js
- qa-loteria.mjs
- rondas.test.mjs
- vistas/fiesta.js
- vistas/juntos.js
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- voz.js
- vistas/loteria.js
- ref_node_fs
- qa-loteria-cache.mjs
- loteria.test.mjs
- mundo.js
- estado
- camino-destinos-datos.test.mjs
- qa-fiesta.mjs
- Granma Sazón
- fx.js
- Jugar juntos: patrimonio de juegos y convivencia
- audio.test.mjs
- qa-cocina.mjs
- montarUI
- montarEscena
- emblemas.js
- Créditos y procedencia de Granma Sazón
- crearRenderer
- qa-camino.mjs
- qa-rondas.mjs
- ref_node_fs
- camino-juego.test.mjs
- camino-mundo.test.mjs
- crearCamara
- qa-personaje.mjs
- creditos.js
- pj
- qa-juegos.mjs
- u
- validar-camino.mjs
- preguntas.js
- glosario-faltan.mjs
- publicar-pages.mjs
- historia.mjs
- camino-camara.test.mjs
- qa-paquete-viejo.mjs
- qa-cocina-paginas.mjs
- crearJuego
- destinos.js
- cocina.test.mjs
- camino-mates.test.mjs
- plano.js
- vistas/pelicula.js
- camino-preguntas.test.mjs
- svgRemendin
- mezcla.js
- SPEC · El camino por México (mapa 3D jugable)
- habla.js
- 4. Contratos de los módulos
- montar
- lista
- juntos.test.mjs
- render.js
- mezclar
- camino-persistencia.test.mjs
- monito.js
- qa-actualizar.mjs
- animaciones/fiesta.js
- cotorreo.mjs
- j
- consejos.mjs
- recetas.mjs
- sitio.mjs

## God Nodes (most connected - your core abstractions)
1. `u()` - 187 edges
2. `esc()` - 142 edges
3. `../js/state.js?pestanaB` - 102 edges
4. `estado()` - 91 edges
5. `pj()` - 87 edges
6. `guardar()` - 80 edges
7. `nat()` - 80 edges
8. `montarUI()` - 79 edges
9. `Cambios frente al SPEC original` - 62 edges
10. `jugar()` - 61 edges

## Surprising Connections (you probably didn't know these)
- `4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo` --references--> `armarMision()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/preguntas.js
- `Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)` --references--> `recetas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego)` --references--> `svgPersonaje()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/mipersonaje.js
- `Jarabe Tapatío y motor por secciones` --references--> `unidadesPorCompas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/musica.js
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js

## Import Cycles
- None detected.

## Communities (126 total, 9 thin omitted)

### Community 0 - "cuenta/[[ruta]].js"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "permisos.js"
Cohesion: 0.05
Nodes (77): hilo(), logoVapor(), aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), versionInstalada() (+69 more)

### Community 2 - "js/descargas.js"
Cohesion: 0.11
Nodes (39): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026), Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios (+31 more)

### Community 3 - "build.mjs"
Cohesion: 0.08
Nodes (19): audioFiles, audios, bibliaFiles, esc(), hash, hashLot, historia2, historia3 (+11 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "loteria/[[ruta]].js"
Cohesion: 0.20
Nodes (18): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+10 more)

### Community 7 - "provider.js"
Cohesion: 0.15
Nodes (13): BibleProvider, FLAGS, PROXY_URL, versionPorId(), libros(), LocalPublicDomain, parsearReferencia(), listBooks() (+5 more)

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.11
Nodes (29): Granma nueva: más llenita y más tierna (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), brazoD(), brazoI(), cuenco(), ESCENAS, f(), FLOJAS (+21 more)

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
Cohesion: 0.07
Nodes (21): ./assets/animaciones/index.js, ejs, errores, fallas, hist, malas, nom, pal (+13 more)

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
Cohesion: 0.04
Nodes (56): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Avisos con días y «Te espero en clase» (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026) (+48 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "ui.js"
Cohesion: 0.09
Nodes (46): ahoraMs(), alternarZona(), ANCHO_LATERAL, armarTarjetas(), bonito(), cero(), cicloEnfoque(), crearSesionMision() (+38 more)

### Community 21 - "mallas.js"
Cohesion: 0.11
Nodes (36): Acum, aRGB(), armar(), cinta(), color, conteos(), cuad(), dim() (+28 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "audio.js"
Cohesion: 0.15
Nodes (19): cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), fundido(), sfx(), soltar(), sonidoActivo() (+11 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.08
Nodes (23): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+15 more)

### Community 28 - "ref_node_module"
Cohesion: 0.06
Nodes (27): errores, fallas, librosDistintos, RAIZ, srv, TIPOS, n(), R (+19 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "index.js"
Cohesion: 0.17
Nodes (20): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+12 more)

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
Nodes (48): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), leerVolumenes(), limitar(), ponerVolumen(), VERSIONES, C (+40 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "montar"
Cohesion: 0.23
Nodes (20): convivencia(), siguienteNivel(), mmss(), api(), montar(), celebrar(), crear(), detener() (+12 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.21
Nodes (19): aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle(), paraLaCuenta() (+11 more)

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

### Community 45 - "../js/state.js?pestanaB"
Cohesion: 0.09
Nodes (43): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+35 more)

### Community 46 - "datos.js"
Cohesion: 0.11
Nodes (35): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), camino(), cargarJSON(), CARGAS, historia(), historia2(), historia3() (+27 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.12
Nodes (39): ajustarZonasTactiles(), anclarZoom(), clamp(), escalaAjustada(), escalaSeguir(), fin(), limitarCentro(), montarPlano() (+31 more)

### Community 49 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "vistas/rondas.js"
Cohesion: 0.36
Nodes (10): rondas(), duracionDe(), renglonEn(), tonadaDe(), cuerpo(), letra(), lista(), montar() (+2 more)

### Community 55 - "js/personajes.js"
Cohesion: 0.33
Nodes (5): ALT, ANTIGUOS, ESTADOS, estadoValido(), rutaPj()

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.13
Nodes (28): hz(), notasDelAcorde(), unidadesPorCompas(), choques(), clase(), clasesDelAcorde(), compasesDe(), DUROS (+20 more)

### Community 58 - "vistas/fiesta.js"
Cohesion: 0.08
Nodes (57): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario() (+49 more)

### Community 59 - "vistas/juntos.js"
Cohesion: 0.14
Nodes (36): enlaceWhatsApp(), urlApp(), animar(), agregar(), caja(), CLAVE, conNombre(), escoger() (+28 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "voz.js"
Cohesion: 0.16
Nodes (20): La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decir(), decirSintetica(), decirUna() (+12 more)

### Community 63 - "vistas/loteria.js"
Cohesion: 0.21
Nodes (21): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+13 more)

### Community 64 - "ref_node_fs"
Cohesion: 0.22
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 65 - "qa-loteria-cache.mjs"
Cohesion: 0.22
Nodes (7): { chromium }, errores, estado, fallas, R, srv, T

### Community 66 - "loteria.test.mjs"
Cohesion: 0.16
Nodes (17): ORIGEN, VIDA_MS, loteria(), armarPartida(), azar(), barajar(), cartaEn(), casillasDe() (+9 more)

### Community 67 - "mundo.js"
Cohesion: 0.07
Nodes (34): emblemaDe(), ambienteDe(), ANCHO, azar(), celdaDe(), CLAVES, componentes(), crearMundo() (+26 more)

### Community 68 - "estado"
Cohesion: 0.19
Nodes (25): versionesDe(), getPassage(), botonWhatsApp(), estado(), nat(), revisarInsignias(), tgt(), resaltar() (+17 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.08
Nodes (36): 4.7 `mundo.js` (A3), estadoEn(), ALCOHOL, ALCOHOL_EXACTO, ARCHIVO_DESTINOS, CAMPOS, cargarContexto(), coma() (+28 more)

### Community 70 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "fx.js"
Cohesion: 0.17
Nodes (19): coloquial(), hablar(), texto(), anotar(), buscar(), cargar(), cargarBiblico(), cerrarGlosa() (+11 more)

### Community 73 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.17
Nodes (11): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 3: rondas (`#/rondas`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia (+3 more)

### Community 74 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.14
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 76 - "montarUI"
Cohesion: 0.14
Nodes (38): montarUI(), abrirDestinos(), abrirHoja(), abrirPostal(), abrirViaje(), aceptarViaje(), actualizar(), actualizarHud() (+30 more)

### Community 77 - "montarEscena"
Cohesion: 0.10
Nodes (31): ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose(), montarEscena() (+23 more)

### Community 78 - "emblemas.js"
Cohesion: 0.15
Nodes (32): arbol(), arco(), ave(), bola(), cajaDe(), casa(), dosAguas(), emblema() (+24 more)

### Community 79 - "Créditos y procedencia de Granma Sazón"
Cohesion: 0.29
Nodes (6): Créditos y procedencia de Granma Sazón, De terceros, Música y sonido, Notas, Personajes y dibujos, Textos y juegos

### Community 80 - "crearRenderer"
Cohesion: 0.13
Nodes (34): 4.4 `render.js` (A2) — renderer WebGL propio, ahora(), crearRenderer(), alContextoPerdido(), alContextoRecuperado(), aplicarTamano(), atributosMalla(), calidad() (+26 more)

### Community 81 - "qa-camino.mjs"
Cohesion: 0.07
Nodes (17): abrir(), avisos, CAPT, cerrarHoja(), { chromium }, dormir(), errores, estadoBase() (+9 more)

### Community 82 - "qa-rondas.mjs"
Cohesion: 0.15
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 83 - "ref_node_fs"
Cohesion: 0.05
Nodes (38): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+30 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (25): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), num(), RADIO_AVISO, RADIO_PARADA (+17 more)

### Community 85 - "camino-mundo.test.mjs"
Cohesion: 0.08
Nodes (23): EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, crearProyector(), E, m(), t() (+15 more)

### Community 86 - "crearCamara"
Cohesion: 0.17
Nodes (25): ahora(), crearCamara(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar(), alTeclaAbajo() (+17 more)

### Community 87 - "qa-personaje.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, errores, fallas, R, srv, T

### Community 88 - "creditos.js"
Cohesion: 0.08
Nodes (20): CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica, NOTAS, PROPIO (+12 more)

### Community 89 - "pj"
Cohesion: 0.16
Nodes (45): confeti(), lluviaTortillas(), pantalla(), historiaDe(), pj(), fiesta(), porra(), porraHTML() (+37 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "u"
Cohesion: 0.13
Nodes (39): bilHTML(), CHIP(), estrellasHTML(), abrirAyuda(), accesoriosNuevosHTML(), cabeceraPostal(), granmaGloboHTML(), htmlLista() (+31 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.11
Nodes (24): 8.5 Datos de los destinos, ALCANCES, ALCOHOL, armarCamino(), bil(), cargarContexto(), faltaTexto(), FEO (+16 more)

### Community 93 - "preguntas.js"
Cohesion: 0.19
Nodes (26): crearAzar(), mezclarCon(), semillaNum(), algunoParecido(), armarComer(), armarMision(), armarOpciones(), armarPalabras() (+18 more)

### Community 94 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 95 - "publicar-pages.mjs"
Cohesion: 0.17
Nodes (10): andar(), DIST, fuera, grandes, INCLUIR, lista, MODELOS, PEDAZO (+2 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.11
Nodes (20): armar(), encuadreMapa(), matrices(), proyectar(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar(), extremosNdcY() (+12 more)

### Community 98 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 99 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 100 - "crearJuego"
Cohesion: 0.15
Nodes (23): 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+15 more)

### Community 101 - "destinos.js"
Cohesion: 0.18
Nodes (22): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), distanciaKm(), esParada(), ESTADOS_POR_ZONA (+14 more)

### Community 102 - "cocina.test.mjs"
Cohesion: 0.19
Nodes (9): Granma cocinando: una escena para cada paso de cada receta (dic 2026), accionDePaso(), limpio(), leer(), RAIZ, recetas, huella(), leer() (+1 more)

### Community 103 - "camino-mates.test.mjs"
Cohesion: 0.15
Nodes (14): puntoEnAnillo(), lerp(), m4, suave(), v3, areaConSigno(), revisar(), triangular() (+6 more)

### Community 104 - "plano.js"
Cohesion: 0.14
Nodes (19): ANCHO, anilloAPath(), bonito(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO, crearMiniMapa(), crearRepartidor() (+11 more)

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.26
Nodes (18): ACCIONES, anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal(), lugar(), lugarDe() (+10 more)

### Community 106 - "camino-preguntas.test.mjs"
Cohesion: 0.14
Nodes (15): normalizarTexto(), MISIONES, PREGUNTAS_POR_MISION, CDM, GDL, LAP, MAZ, palabras4() (+7 more)

### Community 107 - "svgRemendin"
Cohesion: 0.60
Nodes (5): boton(), pivote(), puntada(), rizo(), svgRemendin()

### Community 108 - "mezcla.js"
Cohesion: 0.25
Nodes (17): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), MISIONES, num() (+9 more)

### Community 109 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.12
Nodes (16): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 5. Juego: reglas, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), 8.1 Qué se agrega (+8 more)

### Community 110 - "habla.js"
Cohesion: 0.20
Nodes (15): La película de Granma: arreglos de la revisión independiente (dic 2026), cola, dividir(), escribir(), esperarTurno(), faltaParaHablar(), GESTO, hablar() (+7 more)

### Community 111 - "4. Contratos de los módulos"
Cohesion: 0.13
Nodes (16): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.14 `vistas/camino.js` (A4b), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1) (+8 more)

### Community 112 - "montar"
Cohesion: 0.36
Nodes (15): vozActiva(), accionDe(), montar(), ajusta(), arranca(), avanza(), capa(), ir() (+7 more)

### Community 113 - "lista"
Cohesion: 0.22
Nodes (14): alternarInteres(), interesesDe(), leccionesDe(), limpiarIntereses(), lista(), cambiarUno(), enlacesPostal(), htmlMiniMapa() (+6 more)

### Community 114 - "juntos.test.mjs"
Cohesion: 0.14
Nodes (8): APUESTA, CULPA, D, FEO, GASTO, lista(), R, textos

### Community 115 - "render.js"
Cohesion: 0.17
Nodes (12): BYTES_VERTICE, compilar(), fijarEscena(), normalizarLuz(), programa(), mallaSombra(), partirMalla(), prefijoFragmento() (+4 more)

### Community 116 - "mezclar"
Cohesion: 0.26
Nodes (11): armarEscucha(), material(), MODOS, TXT, armarPrueba(), distintos(), NOTA_MINIMA, repartir() (+3 more)

### Community 117 - "camino-persistencia.test.mjs"
Cohesion: 0.15
Nodes (8): datos, IDS, juegoDe(), mem, mundo, oyentes, puts, R

### Community 118 - "monito.js"
Cohesion: 0.44
Nodes (10): disco(), cilindro(), accesorio(), colorPiel(), crearMonito(), peinadoDe(), pon(), ROPA (+2 more)

### Community 119 - "qa-actualizar.mjs"
Cohesion: 0.22
Nodes (8): errores, estado, fallas, ok(), R, srv, TIPOS, version()

### Community 120 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 121 - "cotorreo.mjs"
Cohesion: 0.33
Nodes (6): cotorreos, lista, P(), QQ, QR, T()

### Community 122 - "j"
Cohesion: 0.47
Nodes (6): capas(), fuente(), glos(), j(), paquetes, peso()

## Knowledge Gaps
- **5 isolated node(s):** `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1134 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `permisos.js`, `js/descargas.js`, `ui.js`, `ejercicios.js`, `montar`, `cuenta.js`, `../js/state.js?pestanaB`, `datos.js`, `montarPlano`, `vistas/rondas.js`, `vistas/fiesta.js`, `vistas/juntos.js`, `vistas/loteria.js`, `loteria.test.mjs`, `estado`, `fx.js`, `montarUI`, `montarEscena`, `pj`, `plano.js`, `vistas/pelicula.js`, `habla.js`, `montar`, `lista`?**
  _High betweenness centrality (0.123) - this node is a cross-community bridge._
- **What connects `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cuenta/[[ruta]].js` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `../js/state.js?pestanaB` connect `../js/state.js?pestanaB` to `permisos.js`, `js/descargas.js`, `ui.js`, `audio.js`, `ejercicios.js`, `cuenta.js`, `datos.js`, `vistas/rondas.js`, `vistas/fiesta.js`, `vistas/juntos.js`, `vistas/loteria.js`, `loteria.test.mjs`, `estado`, `fx.js`, `audio.test.mjs`, `montarEscena`, `pj`, `u`, `plano.js`, `vistas/pelicula.js`, `mezcla.js`, `habla.js`, `camino-persistencia.test.mjs`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Should `permisos.js` be split into smaller, more focused modules?**
  _Cohesion score 0.05147563486616335 - nodes in this community are weakly interconnected._
- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `js/descargas.js`, `ejercicios.js`, `cocina.test.mjs`, `Granma Sazón`, `gen-personajes.mjs`, `datos.js`, `habla.js`, `vistas/fiesta.js`, `voz.js`?**
  _High betweenness centrality (0.050) - this node is a cross-community bridge._
- **Should `js/descargas.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10741971207087486 - nodes in this community are weakly interconnected._