# Graph Report - granma-sazon  (2026-12-04)

## Corpus Check
- 246 files · ~591,835 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 3, .css 3, .webmanifest 1)

## Summary
- 2808 nodes · 7319 edges · 131 communities (116 shown, 15 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 226 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `14657bde`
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
- qa-personaje.mjs
- mallas.js
- ref_node_module
- build-biblia.py
- audio.js
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- ref_node_http
- Las 54 cartas
- visibilidad.js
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
- pj
- hablar.js
- qa-historia1.mjs
- montarPlano
- qa-loteria-familia.mjs
- Recordatorio diario: cómo está armado
- qa-paquete-viejo.mjs
- u
- qa-loteria.mjs
- rondas.test.mjs
- 4. Contratos de los módulos
- vistas/juntos.js
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- granma.js
- vistas/loteria.js
- montarUI
- ref_node_url
- loteria.test.mjs
- mundo.js
- qa-primera-vez.mjs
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
- tgt
- monito.js
- ref_node_assert
- qa-juegos.mjs
- vistas/fiesta.js
- validar-camino.mjs
- preguntas.js
- actualizar.js
- publicar-pages.mjs
- svgCocina
- camino-camara.test.mjs
- onboarding.js
- qa-cocina-paginas.mjs
- crearJuego
- destinos.js
- js/personajes.js
- camino-mates.test.mjs
- vistas/rondas.js
- vistas/pelicula.js
- camino-preguntas.test.mjs
- svgRemendin
- mezcla.js
- SPEC · El camino por México (mapa 3D jugable)
- ritmo.js
- consejos.mjs
- normalizar
- contenido.test.mjs
- oido-propio.js
- camino.js
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- camino-persistencia.test.mjs
- Recordatorio diario con servidor propio (26 nov)
- qa-offline.mjs
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- Recetas por región, con su historia (fase 1, 27 nov)
- cotorreo.mjs
- j
- historia.mjs
- avisos
- bus
- EN_FEMENINO
- MISIONES
- permisos.js

## God Nodes (most connected - your core abstractions)
1. `u()` - 187 edges
2. `esc()` - 142 edges
3. `estado()` - 90 edges
4. `pj()` - 87 edges
5. `montarUI()` - 79 edges
6. `nat()` - 79 edges
7. `guardar()` - 79 edges
8. `Cambios frente al SPEC original` - 62 edges
9. `jugar()` - 61 edges
10. `$$` - 60 edges

## Surprising Connections (you probably didn't know these)
- `Jarabe Tapatío y motor por secciones` --references--> `unidadesPorCompas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/musica.js
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js
- `Etapa 4 descartada y melodías de las rondas afinadas (dic 2026)` --references--> `choques()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/rondas.js
- `Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)` --references--> `recetas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego)` --references--> `svgPersonaje()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/mipersonaje.js

## Import Cycles
- None detected.

## Communities (131 total, 15 thin omitted)

### Community 0 - "cuenta/[[ruta]].js"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "permisos.js"
Cohesion: 0.33
Nodes (14): aBytes(), activarAviso(), avisosActivos(), enviar(), guardarDatosDelAviso(), horaUTC(), mascaraUTC(), quitarAviso() (+6 more)

### Community 2 - "js/descargas.js"
Cohesion: 0.12
Nodes (35): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), activos, alProgreso() (+27 more)

### Community 3 - "build.mjs"
Cohesion: 0.07
Nodes (21): audioFiles, audios, bibliaFiles, esc(), hash, hashLot, historia2, historia3 (+13 more)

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
Cohesion: 0.12
Nodes (24): BibleProvider, FLAGS, PROXY_URL, VERSIONES, versionesDe(), versionPorId(), libros(), LocalPublicDomain (+16 more)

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
Nodes (10): ./js/cuenta.js, abrir(), { chromium }, D, errores, estado(), fallas, R (+2 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Cambios frente al SPEC original"
Cohesion: 0.04
Nodes (49): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026), Dominio propio: granmasazon.app (26 nov) (+41 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.13
Nodes (13): cuerpoBase(), A, ABUELO_ESTADOS, abueloCuerpo(), baston(), brazo(), C, GRANMA_ESTADOS (+5 more)

### Community 20 - "qa-personaje.mjs"
Cohesion: 0.12
Nodes (13): ./assets/animaciones/index.js, { chromium }, errores, fallas, R, srv, T, estado (+5 more)

### Community 21 - "mallas.js"
Cohesion: 0.22
Nodes (22): Acum, aRGB(), armar(), cilindro(), cinta(), cuad(), dim(), ent() (+14 more)

### Community 22 - "ref_node_module"
Cohesion: 0.12
Nodes (13): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ, boton (+5 more)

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
Cohesion: 0.09
Nodes (22): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+14 more)

### Community 28 - "ref_node_http"
Cohesion: 0.07
Nodes (20): errores, estado, fallas, ok(), R, srv, TIPOS, version() (+12 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "visibilidad.js"
Cohesion: 0.53
Nodes (5): alCambiar(), aplicar(), forzarOculta(), pausadas, pausarSiOculta()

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
Cohesion: 0.11
Nodes (45): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), leerVolumenes(), limitar(), ponerVolumen(), C, cargarImg() (+37 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "montar"
Cohesion: 0.21
Nodes (21): convivencia(), cartaEn(), siguienteNivel(), yaSalio(), api(), montar(), celebrar(), crear() (+13 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.20
Nodes (22): El camino por México (dic 2026), aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle() (+14 more)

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

### Community 45 - "pj"
Cohesion: 0.13
Nodes (53): confeti(), lluviaTortillas(), Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), pantalla(), historiaDe(), mapaDe(), pj(), fiesta() (+45 more)

### Community 46 - "hablar.js"
Cohesion: 0.12
Nodes (27): cargarJSON(), CARGAS, historia(), historia2(), historia3(), historia4(), historiaN(), historias() (+19 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.08
Nodes (57): ANCHO, anclarZoom(), anilloAPath(), bonito(), clamp(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO (+49 more)

### Community 49 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 55 - "u"
Cohesion: 0.11
Nodes (45): red(), abrirAyuda(), CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO, resumen() (+37 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.14
Nodes (26): hz(), notasDelAcorde(), choques(), clase(), clasesDelAcorde(), compasesDe(), DUROS, llano() (+18 more)

### Community 58 - "4. Contratos de los módulos"
Cohesion: 0.14
Nodes (15): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1), 4.5 `camara.js` (A2) (+7 more)

### Community 59 - "vistas/juntos.js"
Cohesion: 0.05
Nodes (64): enlaceWhatsApp(), urlApp(), CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica (+56 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "granma.js"
Cohesion: 0.15
Nodes (9): CARAS, ceja(), cejas(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO, lentes (+1 more)

### Community 63 - "vistas/loteria.js"
Cohesion: 0.17
Nodes (24): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+16 more)

### Community 64 - "montarUI"
Cohesion: 0.05
Nodes (111): ahoraMs(), alternarInteres(), alternarZona(), ANCHO_LATERAL, armarTarjetas(), bilHTML(), bonito(), cero() (+103 more)

### Community 65 - "ref_node_url"
Cohesion: 0.12
Nodes (13): anda(), faltan, g, palabrasDe(), R, suma(), { chromium }, errores (+5 more)

### Community 66 - "loteria.test.mjs"
Cohesion: 0.16
Nodes (14): ORIGEN, VIDA_MS, armarPartida(), azar(), barajar(), casillasDe(), cumple(), GRACIA (+6 more)

### Community 67 - "mundo.js"
Cohesion: 0.08
Nodes (31): ambienteDe(), azar(), celdaDe(), CLAVES, componentes(), crearMundo(), camino(), cintaNavegar() (+23 more)

### Community 68 - "qa-primera-vez.mjs"
Cohesion: 0.12
Nodes (11): {chromium}, DOCS, esc(), fmt(), md, { chromium }, ENTORNOS, fallas (+3 more)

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
Cohesion: 0.07
Nodes (38): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR, iniciarAnimaciones() (+30 more)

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
Cohesion: 0.18
Nodes (14): conteos(), esMalla(), validar(), anillosReales, areaArriba(), cerca(), cuadrado, haciaAfuera() (+6 more)

### Community 77 - "montarEscena"
Cohesion: 0.10
Nodes (34): proyectarConMatriz(), ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose() (+26 more)

### Community 78 - "emblemas.js"
Cohesion: 0.14
Nodes (33): arbol(), arco(), ave(), bola(), cajaDe(), casa(), disco(), dosAguas() (+25 more)

### Community 79 - "Créditos y procedencia de Granma Sazón"
Cohesion: 0.29
Nodes (6): Créditos y procedencia de Granma Sazón, De terceros, Música y sonido, Notas, Personajes y dibujos, Textos y juegos

### Community 80 - "crearRenderer"
Cohesion: 0.09
Nodes (45): 4.4 `render.js` (A2) — renderer WebGL propio, ahora(), BYTES_VERTICE, crearRenderer(), alContextoPerdido(), alContextoRecuperado(), aplicarTamano(), atributosMalla() (+37 more)

### Community 81 - "qa-camino.mjs"
Cohesion: 0.07
Nodes (17): abrir(), avisos, CAPT, cerrarHoja(), { chromium }, dormir(), errores, estadoBase() (+9 more)

### Community 82 - "qa-rondas.mjs"
Cohesion: 0.15
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 83 - "ref_node_fs"
Cohesion: 0.06
Nodes (28): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+20 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.11
Nodes (22): ACC_IDS, ACCESORIOS_SELLOS, INSIGNIAS_SELLOS, RADIO_AVISO, RADIO_PARADA, VEL, VEL_PRISA, XP_ACIERTO (+14 more)

### Community 85 - "camino-mundo.test.mjs"
Cohesion: 0.09
Nodes (20): EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, ANCHO, ESCALA, aMundo(), base (+12 more)

### Community 86 - "crearCamara"
Cohesion: 0.16
Nodes (30): ahora(), crearCamara(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar(), alTeclaAbajo() (+22 more)

### Community 87 - "tgt"
Cohesion: 0.18
Nodes (19): botonWhatsApp(), consejos(), cotorreos(), comillas(), ejerciciosDeCapitulo(), otros(), revisarInsignias(), tgt() (+11 more)

### Community 88 - "monito.js"
Cohesion: 0.32
Nodes (11): color, accesorio(), ACCESORIOS, ALTURA, colorPiel(), crearMonito(), peinadoDe(), pon() (+3 more)

### Community 89 - "ref_node_assert"
Cohesion: 0.29
Nodes (6): Granma cocinando: una escena para cada paso de cada receta (dic 2026), accionDePaso(), limpio(), leer(), RAIZ, recetas

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.07
Nodes (70): darVida(), GESTOS, ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido() (+62 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.11
Nodes (24): 8.5 Datos de los destinos, ALCANCES, ALCOHOL, armarCamino(), bil(), cargarContexto(), faltaTexto(), FEO (+16 more)

### Community 93 - "preguntas.js"
Cohesion: 0.23
Nodes (23): mezclarCon(), normalizarTexto(), algunoParecido(), armarComer(), armarOpciones(), armarPalabras(), armarVisitar(), bil() (+15 more)

### Community 94 - "actualizar.js"
Cohesion: 0.57
Nodes (6): aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), vigilarActualizaciones()

### Community 95 - "publicar-pages.mjs"
Cohesion: 0.18
Nodes (10): andar(), DIST, fuera, grandes, INCLUIR, lista, MODELOS, PEDAZO (+2 more)

### Community 96 - "svgCocina"
Cohesion: 0.29
Nodes (9): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+1 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.11
Nodes (19): armar(), matrices(), proyectar(), DIST_MAX, DIST_MIN, factorAspecto(), FOV_BASE, matrizVista() (+11 more)

### Community 98 - "onboarding.js"
Cohesion: 0.32
Nodes (9): AVISO(), avisoHTML(), falta(), lista(), RESPONSABLE, TERMINOS(), terminosHTML(), VERSION_LEGAL (+1 more)

### Community 99 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 100 - "crearJuego"
Cohesion: 0.13
Nodes (26): 4.14 `vistas/camino.js` (A4b), 8.6 Efectos en los demás módulos, emblemaDe(), completo(), crearJuego(), autocaminar(), cancelar(), contar() (+18 more)

### Community 101 - "destinos.js"
Cohesion: 0.18
Nodes (22): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), distanciaKm(), esParada(), ESTADOS_POR_ZONA (+14 more)

### Community 102 - "js/personajes.js"
Cohesion: 0.33
Nodes (5): ALT, ANTIGUOS, ESTADOS, estadoValido(), rutaPj()

### Community 103 - "camino-mates.test.mjs"
Cohesion: 0.15
Nodes (14): puntoEnAnillo(), lerp(), m4, suave(), v3, areaConSigno(), revisar(), triangular() (+6 more)

### Community 104 - "vistas/rondas.js"
Cohesion: 0.29
Nodes (13): Etapa 3: rondas (`#/rondas`), Probar en local, unidadesPorCompas(), duracionDe(), renglonEn(), tiemposDeRenglones(), tonadaDe(), cuerpo() (+5 more)

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.07
Nodes (72): La película de Granma: arreglos de la revisión independiente (dic 2026), La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), ACCIONES, alternarVoz(), cola, detenerHabla(), dividir(), escribir() (+64 more)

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
Cohesion: 0.12
Nodes (16): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 5. Juego: reglas, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), 8.1 Qué se agrega (+8 more)

### Community 110 - "ritmo.js"
Cohesion: 0.70
Nodes (4): clamp(), crearGobernador(), crearRitmo(), fin()

### Community 112 - "normalizar"
Cohesion: 0.67
Nodes (3): esObj(), normalizar(), textos()

### Community 113 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (20): armarPrueba(), distintos(), NOTA_MINIMA, repartir(), tamanoPrueba(), TXT, huellas(), RAIZ (+12 more)

### Community 114 - "oido-propio.js"
Cohesion: 0.22
Nodes (17): limpiar(), calificar(), cargarLibreria(), clave(), conTope(), distancia(), escucharPropio(), GRUPOS (+9 more)

### Community 115 - "camino.js"
Cohesion: 0.14
Nodes (16): hayMundoEnMemoria(), mundoEnMemoria(), pararReloj(), soltarMundo(), camino(), mapaMexico(), cargarCSS(), horaDelDia() (+8 more)

### Community 116 - "Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)"
Cohesion: 0.67
Nodes (3): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

### Community 117 - "camino-persistencia.test.mjs"
Cohesion: 0.14
Nodes (8): datos, IDS, juegoDe(), mem, mundo, oyentes, puts, R

### Community 120 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 124 - "cotorreo.mjs"
Cohesion: 0.33
Nodes (6): cotorreos, lista, P(), QQ, QR, T()

### Community 125 - "j"
Cohesion: 0.47
Nodes (6): capas(), fuente(), glos(), j(), paquetes, peso()

### Community 134 - "permisos.js"
Cohesion: 0.18
Nodes (22): hilo(), logoVapor(), versionInstalada(), resumen(), conectarPermisos(), pintar(), esIOS(), faltaAlgo() (+14 more)

## Knowledge Gaps
- **10 isolated node(s):** `./js/oido-propio.js`, `./vistas/pelicula.js`, `avisos`, `bus`, `EN_FEMENINO` (+5 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1143 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `js/descargas.js`, `permisos.js`, `provider.js`, `Cambios frente al SPEC original`, `ejercicios.js`, `montar`, `cuenta.js`, `pj`, `hablar.js`, `montarPlano`, `vistas/juntos.js`, `vistas/loteria.js`, `montarUI`, `app.js`, `montarEscena`, `tgt`, `vistas/fiesta.js`, `actualizar.js`, `onboarding.js`, `vistas/rondas.js`, `vistas/pelicula.js`, `camino.js`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `montarUI()` (e.g. with `abrirViaje()` and `actualizar()`) actually correct?**
  _`montarUI()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/oido-propio.js`, `./vistas/pelicula.js`, `avisos` to the rest of the system?**
  _10 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cuenta/[[ruta]].js` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `svgCocina`, `Cuentos de Granma (27 nov)`, `ejercicios.js`, `Granma Sazón`, `gen-personajes.mjs`, `vistas/pelicula.js`, `Recetas por región, con su historia (fase 1, 27 nov)`, `pj`, `Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)`, `Recordatorio diario con servidor propio (26 nov)`, `ref_node_assert`, `Voz de los abuelos`, `vistas/fiesta.js`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Should `js/descargas.js` be split into smaller, more focused modules?**
  _Cohesion score 0.1241565452091768 - nodes in this community are weakly interconnected._
- **Why does `montarEscena()` connect `montarEscena` to `crearJuego`, `emblemas.js`, `ritmo.js`, `crearRenderer`, `camino.js`, `mallas.js`, `crearCamara`, `u`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._