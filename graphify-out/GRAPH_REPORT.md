# Graph Report - granma-sazon  (2026-12-04)

## Corpus Check
- 268 files · ~669,639 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: .css 4, (none) 3, .webmanifest 1)

## Summary
- 3118 nodes · 8460 edges · 136 communities (130 shown, 6 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 274 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4d578d88`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- avisos.test.mjs
- mirador.js
- permisos.js
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- ../js/state.js?pestanaB
- provider.js
- gen-personajes.mjs
- publicar.yml
- qa-oido-propio.mjs
- .claude/CLAUDE.md
- voz.js
- qa-animaciones.mjs
- scripts
- qa-juntos.mjs
- qa-hablar-glosario.mjs
- Cambios frente al SPEC original
- qa-pruebas.mjs
- contenido.test.mjs
- u
- mallas.js
- gen-logo.mjs
- build-biblia.py
- escena.js
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- ref_node_http
- Las 54 cartas
- vistas/juntos.js
- api/biblia.js
- Ejemplos: 2 buenos y 2 malos por tipo
- Contenido de Granma Sazón
- Biblia: arquitectura, versiones y derechos
- ejercicios.js
- sw.js
- Granma Sazón — instrucciones para Claude
- Ln
- [archivo].js
- cuenta.js
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 51 frases para grabar
- cuenta/[[ruta]].js
- js/descargas.js
- qa-historia1.mjs
- montarPlano
- qa-regiones.mjs
- Recordatorio diario: cómo está armado
- escrituras/mundo.js
- pj
- qa-loteria.mjs
- rondas.test.mjs
- musica.js
- camino.js
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- habla.js
- receta.js
- mapa-escrituras.mjs
- glosario-faltan.mjs
- qa-loteria-familia.mjs
- mundo.js
- escrituras.test.mjs
- camino-destinos-datos.test.mjs
- qa-fiesta.mjs
- Granma Sazón
- app.js
- qa-escrituras.mjs
- audio.test.mjs
- qa-cocina.mjs
- escrituras.js
- montarEscena
- emblemas.js
- Créditos y procedencia de Granma Sazón
- crearRenderer
- qa-camino.mjs
- qa-rondas.mjs
- audios.mjs
- camino-juego.test.mjs
- montar
- crearCamara
- loteria/[[ruta]].js
- camino-mundo.test.mjs
- loteria.test.mjs
- qa-juegos.mjs
- vistas/fiesta.js
- validar-camino.mjs
- preguntas.js
- oido-propio.js
- ref_node_module
- svgCocina
- camino-camara.test.mjs
- publicar-pages.mjs
- qa-cocina-paginas.mjs
- crearJuego
- destinos.js
- contenido.test.mjs
- camino-mallas.test.mjs
- qa-loteria-cache.mjs
- vistas/pelicula.js
- camino-preguntas.test.mjs
- SPEC · El camino por México (mapa 3D jugable)
- mezcla.js
- voz-granma.test.mjs
- monumentos.js
- vistas/rondas.js
- montarUI
- rebano.js
- qa-offline.mjs
- js/legal.js
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- camino-persistencia.test.mjs
- vozActiva
- Jugar juntos: patrimonio de juegos y convivencia
- cotorreo.mjs
- esfera
- mirador-vista.js
- ref_node_assert
- audios-granma.mjs
- qa-paquete-viejo.mjs
- actualizar.js
- ref_node_fs
- escrituras/ui.js
- Cómo extender la app (estructura lista para crecer)
- coloquial.js
- vistas/biblia.js
- juegos-calle.test.mjs
- cuentas.test.mjs
- svgRemendin
- logoVapor

## God Nodes (most connected - your core abstractions)
1. `u()` - 210 edges
2. `esc()` - 154 edges
3. `../js/state.js?pestanaB` - 105 edges
4. `montarUI()` - 91 edges
5. `estado()` - 91 edges
6. `pj()` - 89 edges
7. `nat()` - 85 edges
8. `guardar()` - 79 edges
9. `Cambios frente al SPEC original` - 68 edges
10. `$$` - 66 edges

## Surprising Connections (you probably didn't know these)
- `Giroscopio de «Mirar alrededor»: de pie, reclinado y acostado (dic 2026)` --references--> `vistaDeOrientacion()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/camino/mirador-vista.js
- `4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo` --references--> `armarMision()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/preguntas.js
- `4.4 `render.js` (A2) — renderer WebGL propio` --references--> `dibujar()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/render.js
- `Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)` --references--> `recetas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `Premium de $50 MXN` --references--> `descargar()`  [INFERRED]
  docs/EXTENDER.md → js/descargas.js

## Import Cycles
- None detected.

## Communities (136 total, 6 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.14
Nodes (23): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+15 more)

### Community 1 - "mirador.js"
Cohesion: 0.10
Nodes (46): cercanos(), coordOk(), ROSA, rumboEntre(), emblemaDe(), unir(), validar(), abanico() (+38 more)

### Community 2 - "permisos.js"
Cohesion: 0.15
Nodes (37): versionInstalada(), avisosDisponibles(), notificar(), pedirPermisoDeAviso(), resumen(), conectarPermisos(), pintar(), esIOS() (+29 more)

### Community 3 - "build.mjs"
Cohesion: 0.07
Nodes (27): audioFiles, audios, bibliaFiles, capas(), esc(), fuente(), glos(), hash (+19 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "../js/state.js?pestanaB"
Cohesion: 0.08
Nodes (58): botonWhatsApp(), cargarJSON(), CARGAS, coloquial(), consejos(), convivencia(), cotorreos(), escrituras() (+50 more)

### Community 7 - "provider.js"
Cohesion: 0.19
Nodes (6): BibleProvider, libros(), LocalPublicDomain, parsearReferencia(), RemoteLicensed, sinAcentos()

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.13
Nodes (23): Granma cocinando: una escena para cada paso de cada receta (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), accionDePaso(), brazoD(), brazoI(), cuenco(), ESCENAS, f() (+15 more)

### Community 9 - "publicar.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, jobs, publicar, name, on, push (+12 more)

### Community 10 - "qa-oido-propio.mjs"
Cohesion: 0.07
Nodes (21): ./js/oido-propio.js, EN, ESTADOS, PROY, R, tmp, CAPT, { chromium } (+13 more)

### Community 12 - "voz.js"
Cohesion: 0.16
Nodes (22): La película de Granma: arreglos de la revisión independiente (dic 2026), La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decir(), decirPreferido() (+14 more)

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
Nodes (57): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Avisos con días y «Te espero en clase» (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026) (+49 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "u"
Cohesion: 0.06
Nodes (119): puntoCardinal(), ahoraMs(), alternarInteres(), alternarZona(), armarTarjetas(), bilHTML(), bonito(), cero() (+111 more)

### Community 21 - "mallas.js"
Cohesion: 0.17
Nodes (25): disco(), reconstruirEmblemas(), Acum, aRGB(), armar(), cilindro(), cinta(), conteos() (+17 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "escena.js"
Cohesion: 0.09
Nodes (38): proyectarConMatriz(), lugarEnPantalla(), ahora(), ANCHOS, BANCA, COLOR_ORO, COLOR_TENUE, CORTES (+30 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.08
Nodes (23): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+15 more)

### Community 28 - "ref_node_http"
Cohesion: 0.06
Nodes (24): B, formas, G, RAIZ, errores, estado, fallas, ok() (+16 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "vistas/juntos.js"
Cohesion: 0.07
Nodes (55): enlaceWhatsApp(), urlApp(), CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica (+47 more)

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
Cohesion: 0.12
Nodes (40): Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), sfx(), C, cargarImg(), generarConstancia(), BORRADO_MS, jugar(), borrarLuego() (+32 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.20
Nodes (9): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: si es de internet o de IA, se avisa que puede tener errores, Regla permanente: todo va en granmasazon.app (+1 more)

### Community 38 - "Ln"
Cohesion: 0.15
Nodes (23): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), historiaN(), historias(), mapaDe(), numeroDe(), recetas(), ALT, ANTIGUOS (+15 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.19
Nodes (21): El camino por México (dic 2026), aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle() (+13 more)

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

### Community 45 - "cuenta/[[ruta]].js"
Cohesion: 0.20
Nodes (17): atender(), cookie(), deB64u(), DIAS_SESION, EMISORES, hex(), json(), leerCookie() (+9 more)

### Community 46 - "js/descargas.js"
Cohesion: 0.16
Nodes (30): instalar(), activos, alProgreso(), bajarArchivo(), borrar(), bus, descargar(), descargarTodo() (+22 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.06
Nodes (68): ajustarZonasTactiles(), ANCHO, anclarZoom(), anilloAPath(), bonito(), clamp(), COLOR_DEFECTO, colorDe() (+60 more)

### Community 49 - "qa-regiones.mjs"
Cohesion: 0.17
Nodes (10): CAPT, { chromium }, errores, estado, fallas, grupos, R, reg (+2 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "escrituras/mundo.js"
Cohesion: 0.12
Nodes (31): lerp(), suave(), aGeo(), ANCHO, CAJA, FALLA, FONDO, kmEntre() (+23 more)

### Community 55 - "pj"
Cohesion: 0.11
Nodes (67): confeti(), confetiMexicano(), lluviaTortillas(), pantalla(), historia2(), historia3(), historia4(), historiaDe() (+59 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.13
Nodes (27): Etapa 4 descartada y melodías de las rondas afinadas (dic 2026), hz(), notasDelAcorde(), choques(), clase(), clasesDelAcorde(), compasesDe(), DUROS (+19 more)

### Community 58 - "musica.js"
Cohesion: 0.14
Nodes (19): cadenaUnica(), canalMusica(), desbloquear(), fundido(), leerVolumenes(), limitar(), ponerVolumen(), soltar() (+11 more)

### Community 59 - "camino.js"
Cohesion: 0.23
Nodes (15): 4.14 `vistas/camino.js` (A4b), mundoEnMemoria(), pararReloj(), soltarMundo(), entradaAMundo(), camino(), mapaMexico(), SinDescargar (+7 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "habla.js"
Cohesion: 0.08
Nodes (41): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR, iniciarAnimaciones() (+33 more)

### Community 63 - "receta.js"
Cohesion: 0.17
Nodes (24): alternar(), nuevo(), reiniciar(), restante(), revisar(), timers, texto(), toast() (+16 more)

### Community 64 - "mapa-escrituras.mjs"
Cohesion: 0.08
Nodes (18): aMar, arcos, aristas, aTierra, CAJA, campo, COLS, FILAS (+10 more)

### Community 65 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 66 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 67 - "mundo.js"
Cohesion: 0.06
Nodes (37): ambienteDe(), azar(), celdaDe(), CLAVES, componentes(), crearMundo(), camino(), cintaNavegar() (+29 more)

### Community 68 - "escrituras.test.mjs"
Cohesion: 0.12
Nodes (18): aMundo(), armarSendero(), libroDeCapitulo(), sDeCapitulos(), armarEscrituras(), AVISO, bil(), CAJA (+10 more)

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
Cohesion: 0.11
Nodes (33): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+25 more)

### Community 73 - "qa-escrituras.mjs"
Cohesion: 0.11
Nodes (13): abrir(), CAPT, cerrar(), { chromium }, dormir(), errores, estadoBase(), fallas (+5 more)

### Community 74 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.10
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 76 - "escrituras.js"
Cohesion: 0.24
Nodes (18): colocarLugares(), armarPlan(), capitulosDe(), diaDe(), guardarAvance(), lecturaDelDia(), leerAvance(), limpio() (+10 more)

### Community 77 - "montarEscena"
Cohesion: 0.09
Nodes (35): ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose(), montarEscena() (+27 more)

### Community 78 - "emblemas.js"
Cohesion: 0.14
Nodes (32): arbol(), arco(), ave(), bola(), cajaDe(), casa(), dosAguas(), emblema() (+24 more)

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

### Community 83 - "audios.mjs"
Cohesion: 0.15
Nodes (6): RAIZ, SALIDA, consejos, lista, historia, PALABRAS_INTERES

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (24): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), RADIO_AVISO, RADIO_PARADA, textos() (+16 more)

### Community 85 - "montar"
Cohesion: 0.22
Nodes (21): cartaEn(), siguienteNivel(), yaSalio(), api(), montar(), celebrar(), crear(), detener() (+13 more)

### Community 86 - "crearCamara"
Cohesion: 0.15
Nodes (31): El Camino de las Escrituras: la Biblia entera sobre su mapa (dic 2026), ahora(), crearCamara(), acercarMapa(), actualizar(), alBajar(), alMover(), alRueda() (+23 more)

### Community 87 - "loteria/[[ruta]].js"
Cohesion: 0.20
Nodes (18): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+10 more)

### Community 88 - "camino-mundo.test.mjs"
Cohesion: 0.09
Nodes (20): EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, ACCESORIOS, ALTURA, ANCHO, aMundo() (+12 more)

### Community 89 - "loteria.test.mjs"
Cohesion: 0.16
Nodes (14): ORIGEN, VIDA_MS, armarPartida(), azar(), barajar(), casillasDe(), cumple(), GRACIA (+6 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.06
Nodes (73): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo (+65 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.11
Nodes (26): 10. «Mirar alrededor»: vista 360 dibujada y km en línea recta (pedido del dueño, dic 2026), ALCANCES, ALCOHOL, armarCamino(), bil(), cargarContexto(), ESCENAS_MIRADOR, faltaTexto() (+18 more)

### Community 93 - "preguntas.js"
Cohesion: 0.23
Nodes (23): mezclarCon(), normalizarTexto(), algunoParecido(), armarComer(), armarOpciones(), armarPalabras(), armarVisitar(), bil() (+15 more)

### Community 94 - "oido-propio.js"
Cohesion: 0.19
Nodes (19): Micrófono que se trababa y modo perezoso palabra por palabra (27 nov), limpiar(), audioDelToque(), calificar(), cargarLibreria(), clave(), conTope(), distancia() (+11 more)

### Community 95 - "ref_node_module"
Cohesion: 0.11
Nodes (12): {chromium}, DOCS, esc(), fmt(), md, { chromium }, errores, fallas (+4 more)

### Community 96 - "svgCocina"
Cohesion: 0.21
Nodes (12): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+4 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.10
Nodes (21): armar(), encuadreMapa(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar(), extremosNdcY(), factorAspecto(), FOV_BASE (+13 more)

### Community 98 - "publicar-pages.mjs"
Cohesion: 0.18
Nodes (10): andar(), DIST, fuera, grandes, INCLUIR, lista, MODELOS, PEDAZO (+2 more)

### Community 99 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 100 - "crearJuego"
Cohesion: 0.15
Nodes (24): 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+16 more)

### Community 101 - "destinos.js"
Cohesion: 0.16
Nodes (26): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), crearAzar(), distanciaKm(), esParada() (+18 more)

### Community 102 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (20): material(), MODOS, TXT, armarPrueba(), distintos(), NOTA_MINIMA, repartir(), tamanoPrueba() (+12 more)

### Community 103 - "camino-mallas.test.mjs"
Cohesion: 0.10
Nodes (23): puntoEnAnillo(), color, v3, areaConSigno(), revisar(), triangular(), VACIO(), anillosReales (+15 more)

### Community 104 - "qa-loteria-cache.mjs"
Cohesion: 0.12
Nodes (12): { chromium }, errores, estado, fallas, R, srv, T, boton (+4 more)

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.26
Nodes (18): ACCIONES, anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal(), lugar(), lugarDe() (+10 more)

### Community 106 - "camino-preguntas.test.mjs"
Cohesion: 0.12
Nodes (14): MISIONES, PREGUNTAS_POR_MISION, CDM, GDL, LAP, MAZ, palabras4(), PES (+6 more)

### Community 107 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.11
Nodes (18): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 5. Juego: reglas, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), 8.1 Qué se agrega (+10 more)

### Community 108 - "mezcla.js"
Cohesion: 0.35
Nodes (13): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num(), pad() (+5 more)

### Community 109 - "voz-granma.test.mjs"
Cohesion: 0.24
Nodes (9): codigoDe(), FIESTA, FRASES_APP, frasesGranma(), L(), pad(), RAIZ, RUTA_FRASES (+1 more)

### Community 110 - "monumentos.js"
Cohesion: 0.38
Nodes (12): angel(), arbolito(), BRILLO_AGUA, BRILLO_CONCRETO, CONSTRUCTORES, cristoNoas(), hueso(), lamina() (+4 more)

### Community 111 - "vistas/rondas.js"
Cohesion: 0.22
Nodes (17): Jarabe Tapatío y motor por secciones, Etapa 3: rondas (`#/rondas`), Probar en local, ctxDe(), sonidoActivo(), rondas(), unidadesPorCompas(), duracionDe() (+9 more)

### Community 112 - "montarUI"
Cohesion: 0.30
Nodes (15): montarUI(), abrir(), abrirAyuda(), abrirEstudio(), abrirLectura(), abrirLugar(), abrirPlan(), actualizar() (+7 more)

### Community 113 - "rebano.js"
Cohesion: 0.29
Nodes (11): casa(), COLORES, conContorno(), mallaBanderin(), mallaLugar(), mallaOveja(), mallasPastor(), P (+3 more)

### Community 114 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 115 - "js/legal.js"
Cohesion: 0.32
Nodes (9): AVISO(), avisoHTML(), falta(), lista(), RESPONSABLE, TERMINOS(), terminosHTML(), VERSION_LEGAL (+1 more)

### Community 116 - "Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)"
Cohesion: 0.67
Nodes (3): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

### Community 117 - "camino-persistencia.test.mjs"
Cohesion: 0.14
Nodes (9): MISIONES, datos, IDS, juegoDe(), mem, mundo, oyentes, puts (+1 more)

### Community 118 - "vozActiva"
Cohesion: 0.40
Nodes (14): vozActiva(), accionDe(), montar(), ajusta(), arranca(), avanza(), capa(), ir() (+6 more)

### Community 119 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.20
Nodes (9): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1) (+1 more)

### Community 120 - "cotorreo.mjs"
Cohesion: 0.33
Nodes (6): cotorreos, lista, P(), QQ, QR, T()

### Community 121 - "esfera"
Cohesion: 0.51
Nodes (9): esfera(), accesorio(), colorPiel(), crearMonito(), peinadoDe(), pon(), ROPA, sombreado() (+1 more)

### Community 122 - "mirador-vista.js"
Cohesion: 0.47
Nodes (8): abrirVisor(), diferenciaRumbo(), direccionSol(), gradosPorPixel(), inclinacionInicial(), norm360(), suave(), vistaDeOrientacion()

### Community 123 - "ref_node_assert"
Cohesion: 0.17
Nodes (10): Recetas por región, con su historia (fase 1, 27 nov), Revisión de riesgos de las historias (27 nov), enFrases(), oirHistoria(), textoHistoria(), huella(), leer(), { paquetes } (+2 more)

### Community 124 - "audios-granma.mjs"
Cohesion: 0.24
Nodes (8): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA

### Community 125 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 126 - "actualizar.js"
Cohesion: 0.57
Nodes (6): aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), vigilarActualizaciones()

### Community 127 - "ref_node_fs"
Cohesion: 0.15
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 128 - "escrituras/ui.js"
Cohesion: 0.29
Nodes (6): KM_POR_UNIDAD, MESES, PLANES, ICONO, IDIOMA, leerPref()

### Community 129 - "Cómo extender la app (estructura lista para crecer)"
Cohesion: 0.33
Nodes (5): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios

### Community 130 - "coloquial.js"
Cohesion: 0.40
Nodes (5): CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO

### Community 131 - "vistas/biblia.js"
Cohesion: 0.26
Nodes (14): FLAGS, PROXY_URL, VERSIONES, versionesDe(), versionPorId(), getPassage(), listBooks(), proveedorDe() (+6 more)

### Community 132 - "juegos-calle.test.mjs"
Cohesion: 0.20
Nodes (7): APUESTA, CULPA, D, FEO, IDS, R, textos

### Community 133 - "cuentas.test.mjs"
Cohesion: 0.22
Nodes (5): ORIGEN, b64u(), google(), NONCE, RAIZ

### Community 134 - "svgRemendin"
Cohesion: 0.60
Nodes (5): boton(), pivote(), puntada(), rizo(), svgRemendin()

## Knowledge Gaps
- **5 isolated node(s):** `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1244 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `escrituras/ui.js`, `coloquial.js`, `permisos.js`, `vistas/biblia.js`, `../js/state.js?pestanaB`, `Cambios frente al SPEC original`, `escena.js`, `vistas/juntos.js`, `ejercicios.js`, `Ln`, `cuenta.js`, `js/descargas.js`, `montarPlano`, `pj`, `camino.js`, `habla.js`, `receta.js`, `app.js`, `escrituras.js`, `montarEscena`, `montar`, `vistas/fiesta.js`, `vistas/pelicula.js`, `vistas/rondas.js`, `montarUI`, `js/legal.js`, `vozActiva`, `actualizar.js`?**
  _High betweenness centrality (0.111) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `montarUI()` (e.g. with `abrirViaje()` and `actualizar()`) actually correct?**
  _`montarUI()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.1396011396011396 - nodes in this community are weakly interconnected._
- **Why does `../js/state.js?pestanaB` connect `../js/state.js?pestanaB` to `escrituras/ui.js`, `coloquial.js`, `permisos.js`, `vistas/biblia.js`, `u`, `escena.js`, `vistas/juntos.js`, `ejercicios.js`, `Ln`, `cuenta.js`, `js/descargas.js`, `montarPlano`, `pj`, `musica.js`, `camino.js`, `habla.js`, `receta.js`, `app.js`, `audio.test.mjs`, `escrituras.js`, `montarEscena`, `vistas/fiesta.js`, `contenido.test.mjs`, `vistas/pelicula.js`, `mezcla.js`, `vistas/rondas.js`, `js/legal.js`, `camino-persistencia.test.mjs`, `actualizar.js`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `mirador.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10122448979591837 - nodes in this community are weakly interconnected._
- **Why does `montarEscena()` connect `montarEscena` to `mirador.js`, `emblemas.js`, `montarPlano`, `crearRenderer`, `u`, `mallas.js`, `crearCamara`, `escena.js`, `camino.js`?**
  _High betweenness centrality (0.040) - this node is a cross-community bridge._