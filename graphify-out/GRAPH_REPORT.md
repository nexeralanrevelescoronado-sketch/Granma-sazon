# Graph Report - granma-sazon  (2026-12-09)

## Corpus Check
- 275 files · ~742,092 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: .css 4, (none) 3, .webmanifest 1)

## Summary
- 3224 nodes · 8827 edges · 146 communities (136 shown, 10 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 296 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9c5bad32`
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
- nat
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
- ref_node_path
- build-biblia.py
- escena.js
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- ref_node_url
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
- datos.js
- qa-loteria.mjs
- rondas.test.mjs
- estado
- hablar.js
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- index.js
- receta.js
- permisos.js
- loteria/[[ruta]].js
- qa-loteria-familia.mjs
- mundo.js
- camino/ui.js
- camino-destinos-datos.test.mjs
- unir
- Granma Sazón
- pj
- qa-escrituras.mjs
- audio.test.mjs
- qa-cocina.mjs
- cuenta.js
- montarEscena
- escrituras.js
- Créditos y procedencia de Granma Sazón
- crearRenderer
- qa-camino.mjs
- qa-rondas.mjs
- ref_node_fs
- camino-juego.test.mjs
- loteria.test.mjs
- crearCamara
- voz.js
- qa-offline.mjs
- js/mipersonaje.js
- qa-juegos.mjs
- vistas/fiesta.js
- validar-camino.mjs
- preguntas.js
- qa-oido-propio.mjs
- mezclar
- qa-actualizar.mjs
- camino-camara.test.mjs
- verificar-originales.mjs
- Fiesta con mariachi: música, instrumentos y bailes
- crearJuego
- destinos.js
- camino-preguntas.test.mjs
- camino-mirador.test.mjs
- qa-cocina-paginas.mjs
- vistas/pelicula.js
- qa-loteria-cache.mjs
- SPEC · El camino por México (mapa 3D jugable)
- mezcla.js
- 4. Contratos de los módulos
- unir
- Fiesta con mariachi: música, instrumentos y bailes
- montar
- app.js
- qa-personaje.mjs
- contenido.test.mjs
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- camino-persistencia.test.mjs
- vozActiva
- Jugar juntos: patrimonio de juegos y convivencia
- camino.js
- rondas.test.mjs
- juntos.test.mjs
- enFrases
- tarjetasMision
- armarMundo
- habla.js
- camino-ritmo.test.mjs
- js/personajes.js
- ../js/state.js?pestanaB
- juegos-calle.test.mjs
- htmlLista
- animaciones/fiesta.js
- validar-escrituras.mjs
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- Lt
- actualizar.js
- guion-pdf.mjs
- Cómo extender la app (estructura lista para crecer)
- armarSendero
- svgRemendin
- vistas/rondas.js

## God Nodes (most connected - your core abstractions)
1. `u()` - 211 edges
2. `esc()` - 155 edges
3. `../js/state.js?pestanaB` - 106 edges
4. `montarUI()` - 93 edges
5. `estado()` - 91 edges
6. `pj()` - 89 edges
7. `nat()` - 85 edges
8. `guardar()` - 79 edges
9. `Cambios frente al SPEC original` - 76 edges
10. `unir()` - 72 edges

## Surprising Connections (you probably didn't know these)
- `El Camino de las Escrituras: la Biblia entera sobre su mapa (dic 2026)` --references--> `crearCamara()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/camino/camara.js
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

## Communities (146 total, 10 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "unir"
Cohesion: 0.10
Nodes (45): emblemaDe(), validar(), abanico(), arbusto(), armarMirador(), azar(), barandal(), BARRANCA (+37 more)

### Community 2 - "escrituras.js"
Cohesion: 0.12
Nodes (30): arbol(), arco(), ave(), bola(), cajaDe(), casa(), disco(), dosAguas() (+22 more)

### Community 3 - "build.mjs"
Cohesion: 0.05
Nodes (35): audioFiles, audios, bibliaFiles, capas(), esc(), fuente(), glos(), hash (+27 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "u"
Cohesion: 0.14
Nodes (36): abrirAyuda(), abrirDestinos(), abrirHoja(), abrirPostal(), abrirViaje(), chipsHTML(), fijarEscena(), marcarHistoria() (+28 more)

### Community 7 - "provider.js"
Cohesion: 0.19
Nodes (6): BibleProvider, libros(), LocalPublicDomain, parsearReferencia(), RemoteLicensed, sinAcentos()

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.10
Nodes (32): Granma cocinando: una escena para cada paso de cada receta (dic 2026), Granma nueva: más llenita y más tierna (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), accionDePaso(), brazoD(), brazoI(), cuenco(), ESCENAS (+24 more)

### Community 9 - "publicar.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, jobs, publicar, name, on, push (+12 more)

### Community 10 - "nat"
Cohesion: 0.16
Nodes (19): FLAGS, PROXY_URL, versionesDe(), versionPorId(), getPassage(), listBooks(), proveedorDe(), proveedores (+11 more)

### Community 12 - "mapa-escrituras.mjs"
Cohesion: 0.08
Nodes (18): aMar, arcos, aristas, aTierra, CAJA, campo, COLS, FILAS (+10 more)

### Community 13 - "qa-animaciones.mjs"
Cohesion: 0.07
Nodes (21): ./assets/animaciones/index.js, ejs, errores, fallas, hist, malas, nom, pal (+13 more)

### Community 14 - "scripts"
Cohesion: 0.10
Nodes (19): description, engines, node, name, private, scripts, biblia, build (+11 more)

### Community 15 - "qa-juntos.mjs"
Cohesion: 0.11
Nodes (10): ./js/cuenta.js, abrir(), { chromium }, D, errores, estado(), fallas, R (+2 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Cambios frente al SPEC original"
Cohesion: 0.03
Nodes (58): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Banco de rendimiento de la vista 360 y del mapa (dic 2026), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026) (+50 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "montarUI"
Cohesion: 0.15
Nodes (35): alternarZona(), montarUI(), abrirMirador(), aceptarViaje(), alternarLigero(), alternarMapa(), anunciar(), arrastreHoja() (+27 more)

### Community 21 - "mallas.js"
Cohesion: 0.11
Nodes (34): D_NUBES, Acum, aRGB(), armar(), cinta(), color, conteos(), cuad() (+26 more)

### Community 22 - "ref_node_path"
Cohesion: 0.08
Nodes (19): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ, B (+11 more)

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "escena.js"
Cohesion: 0.09
Nodes (39): proyectarConMatriz(), lugarEnPantalla(), ahora(), ANCHOS, BANCA, COLOR_ORO, COLOR_TENUE, CORTES (+31 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.15
Nodes (12): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+4 more)

### Community 28 - "ref_node_url"
Cohesion: 0.06
Nodes (27): huellas(), RAIZ, VERSIONES_PD, andar(), DIST, fuera, grandes, INCLUIR (+19 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "vistas/juntos.js"
Cohesion: 0.15
Nodes (34): enlaceWhatsApp(), urlApp(), animar(), agregar(), caja(), CLAVE, conNombre(), escoger() (+26 more)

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
Nodes (43): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), leerVolumenes(), limitar(), ponerVolumen(), VERSIONES, C (+35 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.20
Nodes (9): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: si es de internet o de IA, se avisa que puede tener errores, Regla permanente: todo va en granmasazon.app (+1 more)

### Community 38 - "ref_node_module"
Cohesion: 0.04
Nodes (42): errores, fallas, librosDistintos, RAIZ, srv, TIPOS, errores, estado (+34 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.38
Nodes (9): aleatorio(), borrarCuenta(), configCuenta(), cuentaConectada(), entrarConGoogle(), salirDeLaCuenta(), conectarCuenta(), pintar() (+1 more)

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
Cohesion: 0.08
Nodes (57): ANCHO, anclarZoom(), anilloAPath(), bonito(), clamp(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO (+49 more)

### Community 49 - "qa-regiones.mjs"
Cohesion: 0.17
Nodes (10): CAPT, { chromium }, errores, estado, fallas, grupos, R, reg (+2 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "escrituras.test.mjs"
Cohesion: 0.16
Nodes (19): aGeo(), aMundo(), ANCHO, CAJA, FALLA, FONDO, kmEntre(), KX (+11 more)

### Community 55 - "datos.js"
Cohesion: 0.16
Nodes (29): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), cargarJSON(), CARGAS, consejos(), cotorreos(), historia(), historiaN(), historias() (+21 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.12
Nodes (28): Etapa 4 descartada y melodías de las rondas afinadas (dic 2026), ACORDES, armar(), CREDITOS, hz(), leer(), MAESTRO, notasDelAcorde() (+20 more)

### Community 58 - "estado"
Cohesion: 0.20
Nodes (23): confeti(), botonWhatsApp(), coloquial(), sonido, estado(), nat(), revisarInsignias(), tgt() (+15 more)

### Community 59 - "hablar.js"
Cohesion: 0.24
Nodes (14): historia2(), historia3(), historia4(), hablarPausado(), armarEscucha(), material(), MODOS, TXT (+6 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.06
Nodes (20): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+12 more)

### Community 62 - "index.js"
Cohesion: 0.17
Nodes (20): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+12 more)

### Community 63 - "receta.js"
Cohesion: 0.21
Nodes (22): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+14 more)

### Community 64 - "permisos.js"
Cohesion: 0.18
Nodes (28): versionInstalada(), esPersistente(), conectarPermisos(), pintar(), esIOS(), faltaAlgo(), instalada(), permisoAvisos() (+20 more)

### Community 65 - "loteria/[[ruta]].js"
Cohesion: 0.20
Nodes (18): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+10 more)

### Community 66 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 67 - "mundo.js"
Cohesion: 0.04
Nodes (55): 10. «Mirar alrededor»: vista 360 dibujada y km en línea recta (pedido del dueño, dic 2026), EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, ACCESORIOS, ALTURA, ambienteDe() (+47 more)

### Community 68 - "camino/ui.js"
Cohesion: 0.07
Nodes (59): ahoraMs(), alternarInteres(), ANCHO_LATERAL, armarTarjetas(), cero(), cicloEnfoque(), crearSesionMision(), entradaAMundo() (+51 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.08
Nodes (40): 4.7 `mundo.js` (A3), crearProyector(), E, estadoEn(), m(), t(), ALCOHOL, ALCOHOL_EXACTO (+32 more)

### Community 70 - "unir"
Cohesion: 0.20
Nodes (23): reconstruirEmblemas(), esfera(), unir(), accesorio(), colorPiel(), crearMonito(), peinadoDe(), pon() (+15 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "pj"
Cohesion: 0.20
Nodes (32): lluviaTortillas(), platicas(), vibrar(), pj(), fiesta(), porra(), porraHTML(), PORRAS (+24 more)

### Community 73 - "qa-escrituras.mjs"
Cohesion: 0.11
Nodes (13): abrir(), CAPT, cerrar(), { chromium }, dormir(), errores, estadoBase(), fallas (+5 more)

### Community 74 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.10
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 76 - "cuenta.js"
Cohesion: 0.28
Nodes (12): El camino por México (dic 2026), bajarProgreso(), desconectar(), paraLaCuenta(), peso(), sincronizar(), subirProgreso(), terminarEntrada() (+4 more)

### Community 77 - "montarEscena"
Cohesion: 0.10
Nodes (31): ahora(), bonito(), difAng(), fin(), matEsc(), matPose(), montarEscena(), abrirGrupo() (+23 more)

### Community 78 - "escrituras.js"
Cohesion: 0.21
Nodes (21): escrituras(), mapaEscrituras(), colocarLugares(), armarPlan(), capitulosDe(), diaDe(), guardarAvance(), lecturaDelDia() (+13 more)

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

### Community 83 - "ref_node_fs"
Cohesion: 0.07
Nodes (26): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+18 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (25): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), num(), RADIO_AVISO, RADIO_PARADA (+17 more)

### Community 85 - "loteria.test.mjs"
Cohesion: 0.16
Nodes (14): ORIGEN, VIDA_MS, armarPartida(), azar(), barajar(), casillasDe(), cumple(), GRACIA (+6 more)

### Community 86 - "crearCamara"
Cohesion: 0.15
Nodes (28): ahora(), crearCamara(), acercarMapa(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar() (+20 more)

### Community 87 - "voz.js"
Cohesion: 0.16
Nodes (22): La película de Granma: arreglos de la revisión independiente (dic 2026), La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decir(), decirPreferido() (+14 more)

### Community 88 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 89 - "js/mipersonaje.js"
Cohesion: 0.12
Nodes (33): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), actualizar(), alcanza(), arco(), avance() (+25 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.19
Nodes (23): El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario(), ESCENARIOS, FOCOS, fondo(), fondoFeria() (+15 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.11
Nodes (25): Reto de la vista 360 (dic 2026), 8.5 Datos de los destinos, RETO_INFO, ALCANCES, ALCOHOL, armarCamino(), bil(), cargarContexto() (+17 more)

### Community 93 - "preguntas.js"
Cohesion: 0.20
Nodes (27): crearAzar(), mezclarCon(), semillaNum(), algunoParecido(), armarComer(), armarMision(), armarOpciones(), armarPalabras() (+19 more)

### Community 94 - "qa-oido-propio.mjs"
Cohesion: 0.09
Nodes (16): ./js/oido-propio.js, CAPT, { chromium }, ejs, errores, estado, fallas, hastaHablar() (+8 more)

### Community 95 - "mezclar"
Cohesion: 0.39
Nodes (8): otros(), armarPrueba(), distintos(), NOTA_MINIMA, repartir(), tamanoPrueba(), TXT, mezclar()

### Community 96 - "qa-actualizar.mjs"
Cohesion: 0.22
Nodes (8): errores, estado, fallas, ok(), R, srv, TIPOS, version()

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.11
Nodes (21): aplicarArrastre(), armar(), distanciaParada(), encuadreMapa(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar(), extremosNdcY() (+13 more)

### Community 98 - "verificar-originales.mjs"
Cohesion: 0.14
Nodes (26): comprobar(), consHe(), esNT(), FINALES, formaEnAT(), griegoNT(), _he, hebreo() (+18 more)

### Community 99 - "Fiesta con mariachi: música, instrumentos y bailes"
Cohesion: 0.18
Nodes (11): Etapa 3: rondas (dic 2026), Fiesta con mariachi: música, instrumentos y bailes, Granma y su cocina, Jarabe Tapatío (tramo A, en 6/8), Juegos de la calle (dic 2026, etapa 2), Jugar juntos (dic 2026), La voz grabada de Granma (en preparación), Lo que viene con los juegos y las rondas (decidido, todavía sin hacer) (+3 more)

### Community 100 - "crearJuego"
Cohesion: 0.14
Nodes (24): 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+16 more)

### Community 101 - "destinos.js"
Cohesion: 0.18
Nodes (22): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), distanciaKm(), esParada(), ESTADOS_POR_ZONA (+14 more)

### Community 102 - "camino-preguntas.test.mjs"
Cohesion: 0.13
Nodes (16): normalizarTexto(), MISIONES, PREGUNTAS_POR_MISION, CDM, GDL, LAP, MAZ, palabras4() (+8 more)

### Community 103 - "camino-mirador.test.mjs"
Cohesion: 0.16
Nodes (12): puntoEnAnillo(), m4, v3, areaConSigno(), revisar(), triangular(), VACIO(), anillosReales (+4 more)

### Community 104 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.26
Nodes (18): ACCIONES, anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal(), lugar(), lugarDe() (+10 more)

### Community 106 - "qa-loteria-cache.mjs"
Cohesion: 0.10
Nodes (13): { chromium }, errores, estado, fallas, R, srv, T, { chromium } (+5 more)

### Community 107 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.11
Nodes (17): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 5. Juego: reglas, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), 8.1 Qué se agrega (+9 more)

### Community 108 - "mezcla.js"
Cohesion: 0.35
Nodes (13): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num(), pad() (+5 more)

### Community 109 - "4. Contratos de los módulos"
Cohesion: 0.13
Nodes (16): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1), 4.4 `render.js` (A2) — renderer WebGL propio (+8 more)

### Community 110 - "unir"
Cohesion: 0.29
Nodes (30): Faro del Comercio y Cristo de las Noas con más detalle (dic 2026), caja(), cilindro(), angel(), arbolito(), arbolTule(), arcoCabo(), aveQuePlanea() (+22 more)

### Community 111 - "Fiesta con mariachi: música, instrumentos y bailes"
Cohesion: 0.33
Nodes (15): aAltura(), azar(), frondoso(), hojaPalma(), matorral(), nivel(), palma(), pino() (+7 more)

### Community 112 - "montar"
Cohesion: 0.20
Nodes (23): convivencia(), cartaEn(), siguienteNivel(), yaSalio(), api(), montar(), celebrar(), crear() (+15 more)

### Community 113 - "app.js"
Cohesion: 0.10
Nodes (33): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+25 more)

### Community 114 - "qa-personaje.mjs"
Cohesion: 0.20
Nodes (7): ROPAS, { chromium }, errores, fallas, R, srv, T

### Community 115 - "contenido.test.mjs"
Cohesion: 0.10
Nodes (25): limpiar(), calificar(), cargarLibreria(), clave(), conTope(), distancia(), escucharPropio(), GRUPOS (+17 more)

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

### Community 120 - "camino.js"
Cohesion: 0.22
Nodes (15): 4.14 `vistas/camino.js` (A4b), mundoEnMemoria(), pararReloj(), soltarMundo(), camino(), mapaMexico(), SinDescargar, darInsignia() (+7 more)

### Community 121 - "rondas.test.mjs"
Cohesion: 0.06
Nodes (25): CON_CODIGO, creditosMd(), dibujos, GS, musica, PROPIO, REGISTRO, terceros (+17 more)

### Community 122 - "juntos.test.mjs"
Cohesion: 0.12
Nodes (10): GRUPOS, NOTAS, APUESTA, CULPA, D, FEO, GASTO, lista() (+2 more)

### Community 123 - "enFrases"
Cohesion: 0.50
Nodes (5): Recetas por región, con su historia (fase 1, 27 nov), Revisión de riesgos de las historias (27 nov), enFrases(), oirHistoria(), textoHistoria()

### Community 124 - "tarjetasMision"
Cohesion: 0.31
Nodes (9): cercanos(), coordOk(), puntoCardinal(), ROSA, rumboEntre(), botonReto(), miradorHTML(), tarjetasMision() (+1 more)

### Community 125 - "armarMundo"
Cohesion: 0.23
Nodes (15): lerp(), suave(), armarMundo(), altura(), aTierraFirme(), enLago(), islaEn(), sdfEn() (+7 more)

### Community 126 - "habla.js"
Cohesion: 0.23
Nodes (13): cola, dividir(), escribir(), esperarTurno(), faltaParaHablar(), GESTO, hablar(), nodosDeTexto() (+5 more)

### Community 127 - "camino-ritmo.test.mjs"
Cohesion: 0.21
Nodes (8): hayMundoEnMemoria(), clamp(), crearGobernador(), crearRitmo(), fin(), azar(), contar(), R

### Community 128 - "js/personajes.js"
Cohesion: 0.22
Nodes (10): juegosCalle(), ALT, ANTIGUOS, ESTADOS, estadoValido(), rutaPj(), cuerpo(), lista() (+2 more)

### Community 129 - "../js/state.js?pestanaB"
Cohesion: 0.12
Nodes (37): pantalla(), historiaDe(), comillas(), ejerciciosDeCapitulo(), estrellasDe(), ../js/state.js?pestanaB, actividad(), avisos (+29 more)

### Community 132 - "juegos-calle.test.mjs"
Cohesion: 0.42
Nodes (10): Giroscopio de «Mirar alrededor»: de pie, reclinado y acostado (dic 2026), clamp(), abrirVisor(), diferenciaRumbo(), direccionSol(), gradosPorPixel(), inclinacionInicial(), norm360() (+2 more)

### Community 133 - "htmlLista"
Cohesion: 0.22
Nodes (11): bonito(), CHIP(), estrellasHTML(), fechaCorta(), accesoriosNuevosHTML(), cabeceraPostal(), htmlLista(), listaMisionesHTML() (+3 more)

### Community 134 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 135 - "validar-escrituras.mjs"
Cohesion: 0.25
Nodes (10): armarEscrituras(), AVISO, bil(), CAJA, contiene(), IDIOMAS, J(), norm() (+2 more)

### Community 139 - "Lt"
Cohesion: 0.27
Nodes (10): bilHTML(), hablaVisibleAntes(), infoDe(), granmaGloboHTML(), htmlConocer(), htmlFinMision(), htmlPregunta(), pintarPostal() (+2 more)

### Community 140 - "actualizar.js"
Cohesion: 0.57
Nodes (6): aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), vigilarActualizaciones()

### Community 141 - "guion-pdf.mjs"
Cohesion: 0.33
Nodes (5): {chromium}, DOCS, esc(), fmt(), md

### Community 142 - "Cómo extender la app (estructura lista para crecer)"
Cohesion: 0.33
Nodes (5): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios

### Community 143 - "armarSendero"
Cohesion: 0.40
Nodes (4): armarSendero(), libroDeCapitulo(), sDeCapitulos(), sendero()

### Community 144 - "svgRemendin"
Cohesion: 0.60
Nodes (5): boton(), pivote(), puntada(), rizo(), svgRemendin()

### Community 145 - "vistas/rondas.js"
Cohesion: 0.13
Nodes (26): Jarabe Tapatío y motor por secciones, Etapa 3: rondas (`#/rondas`), Probar en local, cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), fundido() (+18 more)

## Knowledge Gaps
- **5 isolated node(s):** `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1290 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `js/personajes.js`, `../js/state.js?pestanaB`, `htmlLista`, `nat`, `Lt`, `actualizar.js`, `Cambios frente al SPEC original`, `vistas/rondas.js`, `montarUI`, `mallas.js`, `escena.js`, `vistas/juntos.js`, `ejercicios.js`, `cuenta.js`, `onboarding.js`, `permisos.js`, `montarPlano`, `datos.js`, `estado`, `hablar.js`, `receta.js`, `permisos.js`, `camino/ui.js`, `pj`, `cuenta.js`, `montarEscena`, `escrituras.js`, `js/mipersonaje.js`, `vistas/fiesta.js`, `vistas/pelicula.js`, `montar`, `app.js`, `vozActiva`, `camino.js`, `tarjetasMision`, `habla.js`?**
  _High betweenness centrality (0.093) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `montarUI()` (e.g. with `abrirViaje()` and `actualizar()`) actually correct?**
  _`montarUI()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `../js/state.js?pestanaB` connect `../js/state.js?pestanaB` to `js/personajes.js`, `u`, `nat`, `Lt`, `actualizar.js`, `vistas/rondas.js`, `mallas.js`, `escena.js`, `vistas/juntos.js`, `ejercicios.js`, `cuenta.js`, `onboarding.js`, `permisos.js`, `montarPlano`, `datos.js`, `estado`, `hablar.js`, `receta.js`, `permisos.js`, `camino/ui.js`, `pj`, `audio.test.mjs`, `cuenta.js`, `escrituras.js`, `vistas/fiesta.js`, `validar-camino.mjs`, `vistas/pelicula.js`, `mezcla.js`, `app.js`, `contenido.test.mjs`, `camino-persistencia.test.mjs`, `camino.js`, `habla.js`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Should `unir` be split into smaller, more focused modules?**
  _Cohesion score 0.09574468085106383 - nodes in this community are weakly interconnected._
- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `ejercicios.js`, `juegos-calle.test.mjs`, `Granma Sazón`, `gen-personajes.mjs`, `Cuentos de Granma (27 nov)`, `Recordatorio diario con servidor propio (26 nov)`, `enFrases`, `Voz de los abuelos`, `unir`, `vistas/rondas.js`, `Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)`, `voz.js`, `datos.js`, `rondas.test.mjs`, `vistas/fiesta.js`, `validar-camino.mjs`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._