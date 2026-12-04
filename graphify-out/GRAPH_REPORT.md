# Graph Report - granma-sazon  (2026-12-04)

## Corpus Check
- 246 files · ~594,874 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 3, .css 3, .webmanifest 1)

## Summary
- 2815 nodes · 7343 edges · 135 communities (119 shown, 16 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 227 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `085e1bfb`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cuenta/[[ruta]].js
- permisos.js
- js/descargas.js
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- montarUI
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
- ref_node_module
- mallas.js
- gen-logo.mjs
- build-biblia.py
- audio.js
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- ref_node_http
- Las 54 cartas
- habla.js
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
- datos.js
- qa-historia1.mjs
- montarPlano
- qa-loteria-familia.mjs
- Recordatorio diario: cómo está armado
- qa-paquete-viejo.mjs
- esc
- qa-loteria.mjs
- rondas.test.mjs
- juntos.test.mjs
- vistas/juntos.js
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- voz.js
- vistas/loteria.js
- ui.js
- glosario-faltan.mjs
- nat
- mundo.js
- lista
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
- audios-granma.mjs
- camino-juego.test.mjs
- camino-mundo.test.mjs
- crearCamara
- tgt
- monito.js
- ref_node_fs
- qa-juegos.mjs
- vistas/fiesta.js
- validar-camino.mjs
- preguntas.js
- htmlLista
- ref_node_path
- svgCocina
- camino-camara.test.mjs
- onboarding.js
- qa-cocina-paginas.mjs
- crearJuego
- destinos.js
- actualizarHud
- camino-mates.test.mjs
- vistas/rondas.js
- vistas/pelicula.js
- normalizarTexto
- svgRemendin
- mezcla.js
- 4. Contratos de los módulos
- qa-actualizar.mjs
- audios.mjs
- animaciones/fiesta.js
- contenido.test.mjs
- oido-propio.js
- vozActiva
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- camino-persistencia.test.mjs
- Recordatorio diario con servidor propio (26 nov)
- frases-granma.mjs
- pruebas.js
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- Recetas por región, con su historia (fase 1, 27 nov)
- cotorreo.mjs
- j
- historia.mjs
- Malla
- avisos
- bus
- EN_FEMENINO
- MISIONES
- lento.js
- recetas.mjs
- permisos.js

## God Nodes (most connected - your core abstractions)
1. `u()` - 188 edges
2. `esc()` - 142 edges
3. `estado()` - 90 edges
4. `pj()` - 87 edges
5. `montarUI()` - 82 edges
6. `guardar()` - 79 edges
7. `nat()` - 79 edges
8. `Cambios frente al SPEC original` - 62 edges
9. `jugar()` - 61 edges
10. `$$` - 60 edges

## Surprising Connections (you probably didn't know these)
- `Forma de `data/camino.json` (la arma `armarCamino` de `scripts/validar-camino.mjs`; hasta que exista, las pruebas la arman con esa función)` --references--> `armarCamino()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → scripts/validar-camino.mjs
- `4.4 `render.js` (A2) — renderer WebGL propio` --references--> `dibujar()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/render.js
- `4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego)` --references--> `svgPersonaje()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/mipersonaje.js
- `Jarabe Tapatío y motor por secciones` --references--> `unidadesPorCompas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/musica.js
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js

## Import Cycles
- None detected.

## Communities (135 total, 16 thin omitted)

### Community 0 - "cuenta/[[ruta]].js"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "permisos.js"
Cohesion: 0.32
Nodes (16): conectarPermisos(), aBytes(), activarAviso(), avisosActivos(), enviar(), guardarDatosDelAviso(), horaUTC(), mascaraUTC() (+8 more)

### Community 2 - "js/descargas.js"
Cohesion: 0.12
Nodes (36): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), paquetes(), activos (+28 more)

### Community 3 - "build.mjs"
Cohesion: 0.08
Nodes (20): audioFiles, audios, bibliaFiles, esc(), hash, hashLot, historia2, historia3 (+12 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "montarUI"
Cohesion: 0.14
Nodes (34): cicloEnfoque(), montarUI(), abrirAyuda(), abrirDestinos(), abrirHoja(), abrirPostal(), actualizar(), alternarLigero() (+26 more)

### Community 7 - "provider.js"
Cohesion: 0.18
Nodes (8): BibleProvider, PROXY_URL, libros(), LocalPublicDomain, parsearReferencia(), proveedores, RemoteLicensed, sinAcentos()

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.13
Nodes (23): Granma cocinando: una escena para cada paso de cada receta (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), accionDePaso(), brazoD(), brazoI(), cuenco(), ESCENAS, f() (+15 more)

### Community 9 - "publicar.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, jobs, publicar, name, on, push (+12 more)

### Community 10 - "qa-oido-propio.mjs"
Cohesion: 0.07
Nodes (21): ./js/oido-propio.js, EN, ESTADOS, PROY, R, tmp, CAPT, { chromium } (+13 more)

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
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "ref_node_module"
Cohesion: 0.06
Nodes (25): ./assets/animaciones/index.js, { chromium }, errores, fallas, R, srv, T, { chromium } (+17 more)

### Community 21 - "mallas.js"
Cohesion: 0.21
Nodes (23): reconstruirEmblemas(), Acum, aRGB(), armar(), cilindro(), cinta(), cuad(), dim() (+15 more)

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
Cohesion: 0.09
Nodes (22): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+14 more)

### Community 28 - "ref_node_http"
Cohesion: 0.07
Nodes (21): errores, fallas, librosDistintos, RAIZ, srv, TIPOS, n(), R (+13 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "habla.js"
Cohesion: 0.11
Nodes (34): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+26 more)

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
Nodes (45): confetiMexicano(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), leerVolumenes(), limitar(), ponerVolumen(), C, cargarImg(), generarConstancia() (+37 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "montar"
Cohesion: 0.23
Nodes (24): convivencia(), cartaEn(), siguienteNivel(), yaSalio(), u(), api(), montar(), celebrar() (+16 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.16
Nodes (23): El camino por México (dic 2026), aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle() (+15 more)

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
Cohesion: 0.16
Nodes (36): lluviaTortillas(), notaColoquial(), pantalla(), hablar(), fiesta(), porra(), porraHTML(), PORRAS (+28 more)

### Community 46 - "datos.js"
Cohesion: 0.11
Nodes (34): confeti(), «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), camino(), cargarJSON(), CARGAS, coloquial(), historia(), historia2() (+26 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.08
Nodes (57): ANCHO, anclarZoom(), anilloAPath(), bonito(), clamp(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO (+49 more)

### Community 49 - "qa-loteria-familia.mjs"
Cohesion: 0.05
Nodes (51): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+43 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 55 - "esc"
Cohesion: 0.10
Nodes (59): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), bilHTML(), granmaGloboHTML(), htmlPregunta(), tarjetaHTML(), historiaDe(), historiaN(), historias() (+51 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.13
Nodes (28): hz(), notasDelAcorde(), unidadesPorCompas(), choques(), clase(), clasesDelAcorde(), compasesDe(), DUROS (+20 more)

### Community 58 - "juntos.test.mjs"
Cohesion: 0.08
Nodes (22): CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica, NOTAS, PROPIO (+14 more)

### Community 59 - "vistas/juntos.js"
Cohesion: 0.14
Nodes (36): enlaceWhatsApp(), urlApp(), animar(), agregar(), caja(), CLAVE, conNombre(), escoger() (+28 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "voz.js"
Cohesion: 0.14
Nodes (23): La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decir(), decirPreferido(), decirSintetica() (+15 more)

### Community 63 - "vistas/loteria.js"
Cohesion: 0.17
Nodes (24): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+16 more)

### Community 64 - "ui.js"
Cohesion: 0.10
Nodes (39): alternarZona(), ANCHO_LATERAL, armarTarjetas(), cero(), crearSesionMision(), entradaAMundo(), esObj(), hablaVisibleAntes() (+31 more)

### Community 65 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 66 - "nat"
Cohesion: 0.19
Nodes (21): FLAGS, VERSIONES, versionesDe(), versionPorId(), getPassage(), listBooks(), proveedorDe(), search() (+13 more)

### Community 67 - "mundo.js"
Cohesion: 0.07
Nodes (39): 8.6 Efectos en los demás módulos, emblemaDe(), ruta(), ambienteDe(), azar(), celdaDe(), CLAVES, componentes() (+31 more)

### Community 68 - "lista"
Cohesion: 0.18
Nodes (16): alternarInteres(), leccionesDe(), limpiarIntereses(), lista(), abrirViaje(), cambiarUno(), enlacesPostal(), htmlConocer() (+8 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.08
Nodes (36): 4.7 `mundo.js` (A3), estadoEn(), ALCOHOL, ALCOHOL_EXACTO, ARCHIVO_DESTINOS, CAMPOS, cargarContexto(), coma() (+28 more)

### Community 70 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "app.js"
Cohesion: 0.13
Nodes (27): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+19 more)

### Community 73 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.17
Nodes (11): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 3: rondas (`#/rondas`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia (+3 more)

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
Cohesion: 0.09
Nodes (38): proyectarConMatriz(), ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose() (+30 more)

### Community 78 - "emblemas.js"
Cohesion: 0.13
Nodes (36): arbol(), arco(), ave(), bola(), cajaDe(), casa(), disco(), dosAguas() (+28 more)

### Community 79 - "Créditos y procedencia de Granma Sazón"
Cohesion: 0.29
Nodes (6): Créditos y procedencia de Granma Sazón, De terceros, Música y sonido, Notas, Personajes y dibujos, Textos y juegos

### Community 80 - "crearRenderer"
Cohesion: 0.09
Nodes (45): ahora(), BYTES_VERTICE, crearRenderer(), alContextoPerdido(), alContextoRecuperado(), aplicarTamano(), atributosMalla(), calidad() (+37 more)

### Community 81 - "qa-camino.mjs"
Cohesion: 0.07
Nodes (17): abrir(), avisos, CAPT, cerrarHoja(), { chromium }, dormir(), errores, estadoBase() (+9 more)

### Community 82 - "qa-rondas.mjs"
Cohesion: 0.15
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 83 - "audios-granma.mjs"
Cohesion: 0.24
Nodes (8): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (25): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), RADIO_AVISO, RADIO_PARADA, textos() (+17 more)

### Community 85 - "camino-mundo.test.mjs"
Cohesion: 0.08
Nodes (22): FAMILIAS, crearProyector(), E, m(), t(), ANCHO, FONDO, RADIO_PARADA (+14 more)

### Community 86 - "crearCamara"
Cohesion: 0.16
Nodes (30): ahora(), crearCamara(), acercarMapa(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar() (+22 more)

### Community 87 - "tgt"
Cohesion: 0.19
Nodes (17): botonWhatsApp(), consejos(), cotorreos(), actividad(), rachaVigente(), revisarInsignias(), tgt(), ayer() (+9 more)

### Community 88 - "monito.js"
Cohesion: 0.32
Nodes (11): color, accesorio(), ACCESORIOS, ALTURA, colorPiel(), crearMonito(), peinadoDe(), pon() (+3 more)

### Community 89 - "ref_node_fs"
Cohesion: 0.12
Nodes (13): leer(), RAIZ, recetas, APUESTA, CULPA, D, FEO, IDS (+5 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.08
Nodes (56): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario() (+48 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.08
Nodes (32): ALCANCES, ALCOHOL, armarCamino(), bil(), cargarContexto(), faltaTexto(), FEO, frases() (+24 more)

### Community 93 - "preguntas.js"
Cohesion: 0.19
Nodes (25): 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, mezclarCon(), algunoParecido(), armarComer(), armarMision(), armarOpciones(), armarPalabras(), armarVisitar() (+17 more)

### Community 94 - "htmlLista"
Cohesion: 0.20
Nodes (11): bonito(), CHIP(), estrellasHTML(), fechaCorta(), interesesDe(), accesoriosNuevosHTML(), cabeceraPostal(), htmlLista() (+3 more)

### Community 95 - "ref_node_path"
Cohesion: 0.05
Nodes (31): huellas(), RAIZ, VERSIONES_PD, B, formas, G, RAIZ, {chromium} (+23 more)

### Community 96 - "svgCocina"
Cohesion: 0.29
Nodes (9): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+1 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.12
Nodes (20): armar(), encuadreMapa(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar(), extremosNdcY(), factorAspecto(), FOV_BASE (+12 more)

### Community 98 - "onboarding.js"
Cohesion: 0.20
Nodes (18): hilo(), logoVapor(), AVISO(), avisoHTML(), falta(), lista(), RESPONSABLE, resumen() (+10 more)

### Community 99 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 100 - "crearJuego"
Cohesion: 0.15
Nodes (23): 4.14 `vistas/camino.js` (A4b), completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+15 more)

### Community 101 - "destinos.js"
Cohesion: 0.17
Nodes (24): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), crearAzar(), distanciaKm(), esParada() (+16 more)

### Community 102 - "actualizarHud"
Cohesion: 0.27
Nodes (10): ahoraMs(), aceptarViaje(), actualizarHud(), avisoAmable(), aVistaSeguir(), irASiguiente(), irCaminando(), llegarEnCamion() (+2 more)

### Community 103 - "camino-mates.test.mjs"
Cohesion: 0.15
Nodes (14): puntoEnAnillo(), lerp(), m4, suave(), v3, areaConSigno(), revisar(), triangular() (+6 more)

### Community 104 - "vistas/rondas.js"
Cohesion: 0.36
Nodes (10): rondas(), duracionDe(), renglonEn(), tonadaDe(), cuerpo(), letra(), lista(), montar() (+2 more)

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.24
Nodes (22): ACCIONES, accionDe(), anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal(), lugar() (+14 more)

### Community 106 - "normalizarTexto"
Cohesion: 0.47
Nodes (6): normalizarTexto(), palabrasDe(), regala(), palabras4(), revisar(), sinRegalo()

### Community 107 - "svgRemendin"
Cohesion: 0.60
Nodes (5): boton(), pivote(), puntada(), rizo(), svgRemendin()

### Community 108 - "mezcla.js"
Cohesion: 0.35
Nodes (13): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num(), pad() (+5 more)

### Community 109 - "4. Contratos de los módulos"
Cohesion: 0.06
Nodes (33): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.1 `mates.js` (A1) (+25 more)

### Community 110 - "qa-actualizar.mjs"
Cohesion: 0.22
Nodes (8): errores, estado, fallas, ok(), R, srv, TIPOS, version()

### Community 111 - "audios.mjs"
Cohesion: 0.22
Nodes (5): RAIZ, SALIDA, consejos, lista, historia

### Community 112 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 113 - "contenido.test.mjs"
Cohesion: 0.09
Nodes (15): CLAVE, COLOQUIAL, coloquialesEn(), TITULO, material(), MODOS, TXT, consejos (+7 more)

### Community 114 - "oido-propio.js"
Cohesion: 0.22
Nodes (17): limpiar(), calificar(), cargarLibreria(), clave(), conTope(), distancia(), escucharPropio(), GRUPOS (+9 more)

### Community 115 - "vozActiva"
Cohesion: 0.50
Nodes (9): vozActiva(), ajusta(), arranca(), avanza(), ir(), para(), pausar(), pinta() (+1 more)

### Community 116 - "Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)"
Cohesion: 0.67
Nodes (3): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

### Community 117 - "camino-persistencia.test.mjs"
Cohesion: 0.14
Nodes (8): datos, IDS, juegoDe(), mem, mundo, oyentes, puts, R

### Community 119 - "frases-granma.mjs"
Cohesion: 0.28
Nodes (8): codigoDe(), FIESTA, FRASES_APP, frasesGranma(), L(), pad(), RAIZ, RUTA_FRASES

### Community 120 - "pruebas.js"
Cohesion: 0.43
Nodes (6): armarPrueba(), distintos(), NOTA_MINIMA, repartir(), tamanoPrueba(), TXT

### Community 124 - "cotorreo.mjs"
Cohesion: 0.33
Nodes (6): cotorreos, lista, P(), QQ, QR, T()

### Community 125 - "j"
Cohesion: 0.47
Nodes (6): capas(), fuente(), glos(), j(), paquetes, peso()

### Community 132 - "lento.js"
Cohesion: 0.53
Nodes (5): esBocina(), iniciarLento(), PEREZOSO, ponerLentos(), pedirLenta()

### Community 134 - "permisos.js"
Cohesion: 0.19
Nodes (17): aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), versionInstalada(), vigilarActualizaciones(), pintar() (+9 more)

## Knowledge Gaps
- **10 isolated node(s):** `./js/oido-propio.js`, `./vistas/pelicula.js`, `avisos`, `bus`, `EN_FEMENINO` (+5 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1144 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `montar` to `permisos.js`, `js/descargas.js`, `lento.js`, `permisos.js`, `montarUI`, `habla.js`, `ejercicios.js`, `cuenta.js`, `pj`, `datos.js`, `montarPlano`, `esc`, `vistas/juntos.js`, `vistas/loteria.js`, `ui.js`, `nat`, `lista`, `app.js`, `montarEscena`, `tgt`, `vistas/fiesta.js`, `htmlLista`, `onboarding.js`, `actualizarHud`, `vistas/rondas.js`, `vistas/pelicula.js`, `contenido.test.mjs`, `vozActiva`?**
  _High betweenness centrality (0.099) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `montarUI()` (e.g. with `abrirViaje()` and `actualizar()`) actually correct?**
  _`montarUI()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/oido-propio.js`, `./vistas/pelicula.js`, `avisos` to the rest of the system?**
  _10 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cuenta/[[ruta]].js` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `pj()` connect `esc` to `ui.js`, `nat`, `ejercicios.js`, `js/descargas.js`, `onboarding.js`, `montarUI`, `montar`, `app.js`, `cuenta.js`, `vistas/pelicula.js`, `vistas/rondas.js`, `pj`, `datos.js`, `contenido.test.mjs`, `tgt`, `vistas/juntos.js`, `vistas/loteria.js`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `js/descargas.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12051282051282051 - nodes in this community are weakly interconnected._
- **Why does `crearJuego()` connect `crearJuego` to `mundo.js`, `destinos.js`, `4. Contratos de los módulos`, `datos.js`, `camino-juego.test.mjs`, `camino-persistencia.test.mjs`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._