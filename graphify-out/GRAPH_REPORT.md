# Graph Report - granma-sazon  (2026-12-03)

## Corpus Check
- 244 files · ~584,210 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 3, .css 3, .webmanifest 1)

## Summary
- 2789 nodes · 7362 edges · 124 communities (115 shown, 9 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 226 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ec80545d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cuenta/[[ruta]].js
- contenido.test.mjs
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
- montarUI
- mallas.js
- gen-logo.mjs
- build-biblia.py
- audio.js
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- qa-offline.mjs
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
- esc
- datos.js
- qa-historia1.mjs
- montarPlano
- qa-loteria-familia.mjs
- Recordatorio diario: cómo está armado
- estado
- js/personajes.js
- qa-loteria.mjs
- rondas.test.mjs
- vistas/fiesta.js
- vistas/juntos.js
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- voz.js
- vistas/loteria.js
- js/mipersonaje.js
- qa-loteria-cache.mjs
- loteria.test.mjs
- mundo.js
- estado
- camino-destinos-datos.test.mjs
- qa-fiesta.mjs
- Granma Sazón
- app.js
- Jugar juntos: patrimonio de juegos y convivencia
- audio.test.mjs
- qa-cocina.mjs
- camino-mallas.test.mjs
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
- extruirAnillo
- validar-camino.mjs
- preguntas.js
- glosario-faltan.mjs
- ref_node_path
- svgCocina
- camino-camara.test.mjs
- qa-paquete-viejo.mjs
- ref_node_http
- crearJuego
- destinos.js
- ref_node_assert
- camino-mates.test.mjs
- camino-contenido.test.mjs
- vistas/pelicula.js
- camino-preguntas.test.mjs
- svgRemendin
- mezcla.js
- SPEC · El camino por México (mapa 3D jugable)
- habla.js
- 4. Contratos de los módulos
- perfil.js
- armarCamino
- juntos.test.mjs
- 8. Destinos por interés: navegar a cualquier ciudad o pueblo (pedido del dueño, dic 2026)
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- camino-persistencia.test.mjs
- Recordatorio diario con servidor propio (26 nov)
- qa-actualizar.mjs
- animaciones/fiesta.js
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- Recetas por región, con su historia (fase 1, 27 nov)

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
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js
- `Etapa 4 descartada y melodías de las rondas afinadas (dic 2026)` --references--> `choques()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/rondas.js
- `4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego)` --references--> `svgPersonaje()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/mipersonaje.js
- `Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)` --references--> `recetas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo` --references--> `armarMision()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/preguntas.js

## Import Cycles
- None detected.

## Communities (124 total, 9 thin omitted)

### Community 0 - "cuenta/[[ruta]].js"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "contenido.test.mjs"
Cohesion: 0.06
Nodes (43): material(), MODOS, TXT, AVISO(), avisoHTML(), falta(), lista(), RESPONSABLE (+35 more)

### Community 2 - "js/descargas.js"
Cohesion: 0.12
Nodes (36): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), paquetes(), activos (+28 more)

### Community 3 - "build.mjs"
Cohesion: 0.05
Nodes (38): RAIZ, SALIDA, audioFiles, audios, bibliaFiles, capas(), esc(), fuente() (+30 more)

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
Cohesion: 0.05
Nodes (32): ./assets/animaciones/index.js, ejs, errores, fallas, hist, malas, nom, pal (+24 more)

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
Nodes (47): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026), Dominio propio: granmasazon.app (26 nov) (+39 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "montarUI"
Cohesion: 0.05
Nodes (109): ahoraMs(), alternarInteres(), alternarZona(), ANCHO_LATERAL, armarTarjetas(), bilHTML(), bonito(), cero() (+101 more)

### Community 21 - "mallas.js"
Cohesion: 0.20
Nodes (31): aRGB(), armar(), cilindro(), cinta(), conteos(), cuad(), dim(), ent() (+23 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "audio.js"
Cohesion: 0.11
Nodes (33): Jarabe Tapatío y motor por secciones, Etapa 3: rondas (`#/rondas`), Probar en local, cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), fundido() (+25 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.09
Nodes (22): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+14 more)

### Community 28 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "index.js"
Cohesion: 0.15
Nodes (22): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+14 more)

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
Cohesion: 0.15
Nodes (36): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), BORRADO_MS, comillas(), ejerciciosDeCapitulo(), jugar(), borrarLuego() (+28 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "montar"
Cohesion: 0.21
Nodes (22): convivencia(), cartaEn(), siguienteNivel(), yaSalio(), api(), montar(), celebrar(), crear() (+14 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.19
Nodes (21): El camino por México (dic 2026), aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle() (+13 more)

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

### Community 45 - "esc"
Cohesion: 0.13
Nodes (55): tarjetaHTML(), historia(), historiaDe(), estrellasDe(), ../js/state.js?pestanaB, actividad(), avisar(), avisos (+47 more)

### Community 46 - "datos.js"
Cohesion: 0.13
Nodes (26): confeti(), cargarJSON(), CARGAS, historia2(), historia3(), historia4(), loteria(), mapaMexico() (+18 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.07
Nodes (64): ANCHO, anclarZoom(), anilloAPath(), bonito(), clamp(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO (+56 more)

### Community 49 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "estado"
Cohesion: 0.13
Nodes (41): aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), versionInstalada(), vigilarActualizaciones(), resumen() (+33 more)

### Community 55 - "js/personajes.js"
Cohesion: 0.20
Nodes (12): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), historiaN(), historias(), mapaDe(), numeroDe(), ALT, ANTIGUOS, ESTADOS (+4 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.14
Nodes (26): hz(), notasDelAcorde(), choques(), clase(), clasesDelAcorde(), compasesDe(), DUROS, llano() (+18 more)

### Community 58 - "vistas/fiesta.js"
Cohesion: 0.16
Nodes (27): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario() (+19 more)

### Community 59 - "vistas/juntos.js"
Cohesion: 0.19
Nodes (22): enlaceWhatsApp(), urlApp(), animar(), conNombre(), escoger(), hayPartida(), MAX_JUGADORES, MIN_JUGADORES (+14 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "voz.js"
Cohesion: 0.16
Nodes (20): La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decir(), decirSintetica(), decirUna() (+12 more)

### Community 63 - "vistas/loteria.js"
Cohesion: 0.19
Nodes (23): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+15 more)

### Community 64 - "js/mipersonaje.js"
Cohesion: 0.15
Nodes (27): actualizar(), alcanza(), arco(), avance(), bandolon(), CUERPOS, desbloqueadas(), flor() (+19 more)

### Community 65 - "qa-loteria-cache.mjs"
Cohesion: 0.22
Nodes (7): { chromium }, errores, estado, fallas, R, srv, T

### Community 66 - "loteria.test.mjs"
Cohesion: 0.16
Nodes (14): ORIGEN, VIDA_MS, armarPartida(), azar(), barajar(), casillasDe(), cumple(), GRACIA (+6 more)

### Community 67 - "mundo.js"
Cohesion: 0.07
Nodes (38): 8.6 Efectos en los demás módulos, emblemaDe(), puntoEnAnillo(), ruta(), ambienteDe(), ANCHO, azar(), celdaDe() (+30 more)

### Community 68 - "estado"
Cohesion: 0.13
Nodes (35): «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), versionesDe(), getPassage(), botonWhatsApp(), coloquial(), consejos(), cotorreos(), juegosCalle() (+27 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.08
Nodes (40): 4.7 `mundo.js` (A3), crearProyector(), E, estadoEn(), m(), t(), ALCOHOL, ALCOHOL_EXACTO (+32 more)

### Community 70 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "app.js"
Cohesion: 0.10
Nodes (32): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+24 more)

### Community 73 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.20
Nodes (9): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1) (+1 more)

### Community 74 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.14
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 76 - "camino-mallas.test.mjs"
Cohesion: 0.20
Nodes (12): color, anillosReales, areaArriba(), cerca(), cuadrado, haciaAfuera(), mapa, normalV() (+4 more)

### Community 77 - "montarEscena"
Cohesion: 0.10
Nodes (32): ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose(), montarEscena() (+24 more)

### Community 78 - "emblemas.js"
Cohesion: 0.14
Nodes (32): arbol(), arco(), ave(), bola(), cajaDe(), casa(), disco(), dosAguas() (+24 more)

### Community 79 - "Créditos y procedencia de Granma Sazón"
Cohesion: 0.29
Nodes (6): Créditos y procedencia de Granma Sazón, De terceros, Música y sonido, Notas, Personajes y dibujos, Textos y juegos

### Community 80 - "crearRenderer"
Cohesion: 0.09
Nodes (46): 4.4 `render.js` (A2) — renderer WebGL propio, ahora(), BYTES_VERTICE, crearRenderer(), alContextoPerdido(), alContextoRecuperado(), aplicarTamano(), atributosMalla() (+38 more)

### Community 81 - "qa-camino.mjs"
Cohesion: 0.07
Nodes (17): abrir(), avisos, CAPT, cerrarHoja(), { chromium }, dormir(), errores, estadoBase() (+9 more)

### Community 82 - "qa-rondas.mjs"
Cohesion: 0.15
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 83 - "ref_node_fs"
Cohesion: 0.08
Nodes (23): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+15 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (25): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), RADIO_AVISO, RADIO_PARADA, textos() (+17 more)

### Community 85 - "camino-mundo.test.mjs"
Cohesion: 0.09
Nodes (20): EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, ACCESORIOS, ALTURA, aMundo(), base (+12 more)

### Community 86 - "crearCamara"
Cohesion: 0.17
Nodes (27): ahora(), crearCamara(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar(), alTeclaAbajo() (+19 more)

### Community 87 - "qa-personaje.mjs"
Cohesion: 0.20
Nodes (7): ROPAS, { chromium }, errores, fallas, R, srv, T

### Community 88 - "creditos.js"
Cohesion: 0.13
Nodes (11): CON_CODIGO, dibujos, GRUPOS, GS, musica, NOTAS, PROPIO, terceros (+3 more)

### Community 89 - "pj"
Cohesion: 0.13
Nodes (35): lluviaTortillas(), CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO, pantalla(), reglas() (+27 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "extruirAnillo"
Cohesion: 0.22
Nodes (8): Acum, extruirAnillo(), inflarAnillo(), leerAnillo(), areaConSigno(), revisar(), triangular(), VACIO()

### Community 92 - "validar-camino.mjs"
Cohesion: 0.20
Nodes (13): ALCANCES, ALCOHOL, bil(), faltaTexto(), FEO, frases(), MARCAS, norm() (+5 more)

### Community 93 - "preguntas.js"
Cohesion: 0.23
Nodes (23): mezclarCon(), normalizarTexto(), algunoParecido(), armarComer(), armarOpciones(), armarPalabras(), armarVisitar(), bil() (+15 more)

### Community 94 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 95 - "ref_node_path"
Cohesion: 0.07
Nodes (25): creditosMd(), REGISTRO, huellas(), RAIZ, VERSIONES_PD, escribirCreditos(), B, formas (+17 more)

### Community 96 - "svgCocina"
Cohesion: 0.29
Nodes (9): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+1 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.10
Nodes (23): armar(), distanciaParada(), encuadreMapa(), matrices(), proyectar(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar() (+15 more)

### Community 98 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 99 - "ref_node_http"
Cohesion: 0.07
Nodes (20): { chromium }, errores, fallas, pasos, R, srv, T, { chromium } (+12 more)

### Community 100 - "crearJuego"
Cohesion: 0.15
Nodes (23): 4.14 `vistas/camino.js` (A4b), completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+15 more)

### Community 101 - "destinos.js"
Cohesion: 0.18
Nodes (22): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), distanciaKm(), esParada(), ESTADOS_POR_ZONA (+14 more)

### Community 102 - "ref_node_assert"
Cohesion: 0.11
Nodes (14): ACCIONES, leer(), RAIZ, recetas, APUESTA, CULPA, D, FEO (+6 more)

### Community 103 - "camino-mates.test.mjs"
Cohesion: 0.18
Nodes (8): lerp(), m4, suave(), v3, anillosReales, cerca(), mapa, vcerca()

### Community 104 - "camino-contenido.test.mjs"
Cohesion: 0.25
Nodes (6): camino, destinos, mapa, R, recetas, ruta

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.19
Nodes (31): vozActiva(), accionDe(), anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal(), lugar() (+23 more)

### Community 106 - "camino-preguntas.test.mjs"
Cohesion: 0.11
Nodes (18): crearAzar(), semillaNum(), armarMision(), MISIONES, PREGUNTAS_POR_MISION, CDM, GDL, LAP (+10 more)

### Community 107 - "svgRemendin"
Cohesion: 0.60
Nodes (5): boton(), pivote(), puntada(), rizo(), svgRemendin()

### Community 108 - "mezcla.js"
Cohesion: 0.35
Nodes (13): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num(), pad() (+5 more)

### Community 109 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.20
Nodes (9): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), Formato de malla (todos los módulos lo usan), SPEC · El camino por México (mapa 3D jugable) (+1 more)

### Community 110 - "habla.js"
Cohesion: 0.20
Nodes (15): La película de Granma: arreglos de la revisión independiente (dic 2026), cola, dividir(), escribir(), esperarTurno(), faltaParaHablar(), GESTO, hablar() (+7 more)

### Community 111 - "4. Contratos de los módulos"
Cohesion: 0.14
Nodes (15): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1), 4.5 `camara.js` (A2) (+7 more)

### Community 112 - "perfil.js"
Cohesion: 0.21
Nodes (15): leerVolumenes(), limitar(), ponerVolumen(), sfx(), VERSIONES, C, cargarImg(), generarConstancia() (+7 more)

### Community 113 - "armarCamino"
Cohesion: 0.29
Nodes (7): 5. Juego: reglas, 8.5 Datos de los destinos, Forma de `data/camino.json` (la arma `armarCamino` de `scripts/validar-camino.mjs`; hasta que exista, las pruebas la arman con esa función), armarCamino(), cargarContexto(), leerContenido(), cargarReales()

### Community 114 - "juntos.test.mjs"
Cohesion: 0.12
Nodes (22): agregar(), caja(), CLAVE, escribir(), igual(), leer(), letras(), limpiaApodo() (+14 more)

### Community 115 - "8. Destinos por interés: navegar a cualquier ciudad o pueblo (pedido del dueño, dic 2026)"
Cohesion: 0.40
Nodes (5): 8.1 Qué se agrega, 8.2 Taxonomías (fijas; las usan los datos, la lógica y la interfaz), 8.3 Navegador «Elige tu destino» (interfaz, A4b), 8.4 Lógica pura: `js/camino/destinos.js` (A4a, sin DOM, probada en Node), 8. Destinos por interés: navegar a cualquier ciudad o pueblo (pedido del dueño, dic 2026)

### Community 116 - "Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)"
Cohesion: 0.67
Nodes (3): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

### Community 117 - "camino-persistencia.test.mjs"
Cohesion: 0.14
Nodes (8): datos, IDS, juegoDe(), mem, mundo, oyentes, puts, R

### Community 119 - "qa-actualizar.mjs"
Cohesion: 0.22
Nodes (8): errores, estado, fallas, ok(), R, srv, TIPOS, version()

### Community 120 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

## Knowledge Gaps
- **5 isolated node(s):** `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1134 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `estado` to `contenido.test.mjs`, `js/descargas.js`, `montarUI`, `audio.js`, `ejercicios.js`, `montar`, `cuenta.js`, `esc`, `datos.js`, `montarPlano`, `estado`, `js/personajes.js`, `vistas/fiesta.js`, `vistas/juntos.js`, `vistas/loteria.js`, `app.js`, `montarEscena`, `pj`, `vistas/pelicula.js`, `habla.js`, `perfil.js`?**
  _High betweenness centrality (0.089) - this node is a cross-community bridge._
- **What connects `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cuenta/[[ruta]].js` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `../js/state.js?pestanaB` connect `esc` to `contenido.test.mjs`, `js/descargas.js`, `montarUI`, `audio.js`, `ejercicios.js`, `cuenta.js`, `datos.js`, `montarPlano`, `estado`, `js/personajes.js`, `vistas/fiesta.js`, `vistas/juntos.js`, `vistas/loteria.js`, `estado`, `app.js`, `audio.test.mjs`, `montarEscena`, `pj`, `vistas/pelicula.js`, `mezcla.js`, `habla.js`, `perfil.js`, `camino-persistencia.test.mjs`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `contenido.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06015037593984962 - nodes in this community are weakly interconnected._
- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `svgCocina`, `ejercicios.js`, `estado`, `Voz de los abuelos`, `Granma Sazón`, `gen-personajes.mjs`, `habla.js`, `Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)`, `Recordatorio diario con servidor propio (26 nov)`, `js/personajes.js`, `audio.js`, `Cuentos de Granma (27 nov)`, `vistas/fiesta.js`, `Recetas por región, con su historia (fase 1, 27 nov)`, `voz.js`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Should `js/descargas.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12051282051282051 - nodes in this community are weakly interconnected._