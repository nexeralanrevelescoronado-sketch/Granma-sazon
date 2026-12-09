# Graph Report - granma-sazon  (2026-12-09)

## Corpus Check
- 272 files · ~736,440 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: .css 4, (none) 3, .webmanifest 1)

## Summary
- 3187 nodes · 8637 edges · 136 communities (124 shown, 12 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 289 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7a3a94c7`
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
- qa-oido-propio.mjs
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
- ref_node_path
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
- pj
- qa-loteria.mjs
- rondas.test.mjs
- musica.js
- pj
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- index.js
- receta.js
- permisos.js
- juntos.test.mjs
- qa-loteria-familia.mjs
- mundo.js
- camino/ui.js
- camino-destinos-datos.test.mjs
- qa-fiesta.mjs
- Granma Sazón
- estado
- qa-escrituras.mjs
- audio.test.mjs
- qa-cocina.mjs
- avisos
- montarEscena
- bus
- Créditos y procedencia de Granma Sazón
- crearRenderer
- qa-camino.mjs
- qa-rondas.mjs
- ref_node_fs
- camino-juego.test.mjs
- EN_FEMENINO
- crearCamara
- voz.js
- MISIONES
- js/mipersonaje.js
- qa-juegos.mjs
- vistas/fiesta.js
- validar-camino.mjs
- preguntas.js
- camino-mundo.test.mjs
- hablar.js
- qa-actualizar.mjs
- camino-camara.test.mjs
- verificar-originales.mjs
- actualizar.js
- crearJuego
- destinos.js
- plano.js
- camino-mirador.test.mjs
- qa-cocina-paginas.mjs
- vistas/pelicula.js
- camino-preguntas.test.mjs
- SPEC · El camino por México (mapa 3D jugable)
- mezcla.js
- 4. Contratos de los módulos
- unir
- Fiesta con mariachi: música, instrumentos y bailes
- montar
- glosario.js
- qa-personaje.mjs
- contenido.test.mjs
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- camino-persistencia.test.mjs
- vozActiva
- Jugar juntos: patrimonio de juegos y convivencia
- qa-loteria-cache.mjs
- guion-pdf.mjs
- enFrases
- tarjetasMision
- qa-paquete-viejo.mjs
- habla.js
- prueba.js
- juegos-calle.test.mjs
- animaciones/fiesta.js
- qa-primera-vez.mjs
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- glosario-faltan.mjs
- Cómo extender la app (estructura lista para crecer)
- vistas/rondas.js

## God Nodes (most connected - your core abstractions)
1. `u()` - 209 edges
2. `esc()` - 154 edges
3. `montarUI()` - 91 edges
4. `estado()` - 90 edges
5. `pj()` - 89 edges
6. `nat()` - 84 edges
7. `guardar()` - 78 edges
8. `Cambios frente al SPEC original` - 74 edges
9. `unir()` - 72 edges
10. `$$` - 66 edges

## Surprising Connections (you probably didn't know these)
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js
- `Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)` --references--> `recetas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `El Camino de las Escrituras: la Biblia entera sobre su mapa (dic 2026)` --references--> `crearCamara()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/camino/camara.js
- `Premium de $50 MXN` --references--> `descargar()`  [INFERRED]
  docs/EXTENDER.md → js/descargas.js
- `4.4 `render.js` (A2) — renderer WebGL propio` --references--> `dibujar()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/render.js

## Import Cycles
- None detected.

## Communities (136 total, 12 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "unir"
Cohesion: 0.10
Nodes (44): emblemaDe(), validar(), abanico(), arbusto(), armarMirador(), azar(), barandal(), BARRANCA (+36 more)

### Community 2 - "escrituras.js"
Cohesion: 0.12
Nodes (28): arbol(), arco(), ave(), bola(), cajaDe(), casa(), disco(), dosAguas() (+20 more)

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
Cohesion: 0.08
Nodes (62): FLAGS, VERSIONES, versionesDe(), versionPorId(), getPassage(), listBooks(), proveedorDe(), search() (+54 more)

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
Cohesion: 0.09
Nodes (16): ./js/oido-propio.js, CAPT, { chromium }, ejs, errores, estado, fallas, hastaHablar() (+8 more)

### Community 12 - "mapa-escrituras.mjs"
Cohesion: 0.08
Nodes (18): aMar, arcos, aristas, aTierra, CAJA, campo, COLS, FILAS (+10 more)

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
Nodes (57): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026), Cuatro monumentos más en la vista 360 (dic 2026) (+49 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "montarUI"
Cohesion: 0.10
Nodes (56): bonito(), montarUI(), abrirDestinos(), abrirHoja(), abrirMirador(), abrirPostal(), abrirViaje(), accesoriosNuevosHTML() (+48 more)

### Community 21 - "mallas.js"
Cohesion: 0.10
Nodes (40): Acum, aRGB(), armar(), cinta(), color, conteos(), cuad(), dim() (+32 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "escena.js"
Cohesion: 0.08
Nodes (42): proyectarConMatriz(), clamp(), crearGobernador(), crearRitmo(), fin(), ahora(), ANCHOS, BANCA (+34 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.08
Nodes (23): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+15 more)

### Community 28 - "ref_node_path"
Cohesion: 0.06
Nodes (25): huellas(), RAIZ, VERSIONES_PD, andar(), DIST, fuera, grandes, INCLUIR (+17 more)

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
Cohesion: 0.10
Nodes (48): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), icono(), pintarCromo(), leerVolumenes(), limitar(), ponerVolumen() (+40 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.20
Nodes (9): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: si es de internet o de IA, se avisa que puede tener errores, Regla permanente: todo va en granmasazon.app (+1 more)

### Community 38 - "ref_node_module"
Cohesion: 0.05
Nodes (34): ./assets/animaciones/index.js, errores, fallas, librosDistintos, RAIZ, srv, TIPOS, n() (+26 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.19
Nodes (20): aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle(), paraLaCuenta() (+12 more)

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
Cohesion: 0.11
Nodes (40): ajustarZonasTactiles(), anclarZoom(), clamp(), escalaAjustada(), escalaSeguir(), fin(), limitarCentro(), montarPlano() (+32 more)

### Community 49 - "qa-regiones.mjs"
Cohesion: 0.17
Nodes (10): CAPT, { chromium }, errores, estado, fallas, grupos, R, reg (+2 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "escrituras.test.mjs"
Cohesion: 0.06
Nodes (70): lerp(), escrituras(), mapaEscrituras(), colocarLugares(), aGeo(), aMundo(), ANCHO, CAJA (+62 more)

### Community 55 - "pj"
Cohesion: 0.21
Nodes (12): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+4 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.13
Nodes (27): hz(), notasDelAcorde(), TONADAS, choques(), clase(), clasesDelAcorde(), compasesDe(), DUROS (+19 more)

### Community 58 - "musica.js"
Cohesion: 0.15
Nodes (17): cadenaUnica(), canalMusica(), desbloquear(), fundido(), sfx(), soltar(), VOLUMEN_POR_DEFECTO, ACORDES (+9 more)

### Community 59 - "pj"
Cohesion: 0.12
Nodes (40): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), botonWhatsApp(), cargarJSON(), CARGAS, coloquial(), consejos(), cotorreos() (+32 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "index.js"
Cohesion: 0.17
Nodes (20): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+12 more)

### Community 63 - "receta.js"
Cohesion: 0.20
Nodes (22): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+14 more)

### Community 64 - "permisos.js"
Cohesion: 0.18
Nodes (28): versionInstalada(), esPersistente(), conectarPermisos(), pintar(), esIOS(), faltaAlgo(), instalada(), permisoAvisos() (+20 more)

### Community 65 - "juntos.test.mjs"
Cohesion: 0.08
Nodes (21): CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica, NOTAS, PROPIO (+13 more)

### Community 66 - "qa-loteria-familia.mjs"
Cohesion: 0.05
Nodes (54): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+46 more)

### Community 67 - "mundo.js"
Cohesion: 0.05
Nodes (49): ambienteDe(), azar(), celdaDe(), CLAVES, componentes(), crearMundo(), camino(), cintaNavegar() (+41 more)

### Community 68 - "camino/ui.js"
Cohesion: 0.08
Nodes (55): ahoraMs(), alternarInteres(), alternarZona(), ANCHO_LATERAL, armarTarjetas(), cero(), cicloEnfoque(), crearSesionMision() (+47 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.08
Nodes (40): 4.7 `mundo.js` (A3), crearProyector(), E, estadoEn(), m(), t(), ALCOHOL, ALCOHOL_EXACTO (+32 more)

### Community 70 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "estado"
Cohesion: 0.09
Nodes (50): lluviaTortillas(), alPonerAlDia(), encabezado, ICONOS, main, nav, navegar(), ponerAlDia() (+42 more)

### Community 73 - "qa-escrituras.mjs"
Cohesion: 0.11
Nodes (13): abrir(), CAPT, cerrar(), { chromium }, dormir(), errores, estadoBase(), fallas (+5 more)

### Community 74 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.10
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 77 - "montarEscena"
Cohesion: 0.11
Nodes (31): ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose(), montarEscena() (+23 more)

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
Cohesion: 0.06
Nodes (32): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+24 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (24): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), RADIO_AVISO, RADIO_PARADA, textos() (+16 more)

### Community 86 - "crearCamara"
Cohesion: 0.15
Nodes (28): ahora(), crearCamara(), acercarMapa(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar() (+20 more)

### Community 87 - "voz.js"
Cohesion: 0.16
Nodes (22): La película de Granma: arreglos de la revisión independiente (dic 2026), La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decir(), decirPreferido() (+14 more)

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
Cohesion: 0.11
Nodes (26): 10. «Mirar alrededor»: vista 360 dibujada y km en línea recta (pedido del dueño, dic 2026), ALCANCES, ALCOHOL, armarCamino(), bil(), cargarContexto(), ESCENAS_MIRADOR, faltaTexto() (+18 more)

### Community 93 - "preguntas.js"
Cohesion: 0.23
Nodes (23): mezclarCon(), normalizarTexto(), algunoParecido(), armarComer(), armarOpciones(), armarPalabras(), armarVisitar(), bil() (+15 more)

### Community 94 - "camino-mundo.test.mjs"
Cohesion: 0.08
Nodes (30): EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, accesorio(), ACCESORIOS, ALTURA, colorPiel() (+22 more)

### Community 95 - "hablar.js"
Cohesion: 0.27
Nodes (13): historia3(), hablarPausado(), armarEscucha(), material(), MODOS, TXT, oidoPropioListo(), fiesta() (+5 more)

### Community 96 - "qa-actualizar.mjs"
Cohesion: 0.22
Nodes (8): errores, estado, fallas, ok(), R, srv, TIPOS, version()

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.11
Nodes (21): aplicarArrastre(), armar(), distanciaParada(), encuadreMapa(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar(), extremosNdcY() (+13 more)

### Community 98 - "verificar-originales.mjs"
Cohesion: 0.14
Nodes (26): comprobar(), consHe(), esNT(), FINALES, formaEnAT(), griegoNT(), _he, hebreo() (+18 more)

### Community 99 - "actualizar.js"
Cohesion: 0.57
Nodes (6): aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), vigilarActualizaciones()

### Community 100 - "crearJuego"
Cohesion: 0.14
Nodes (25): 4.14 `vistas/camino.js` (A4b), 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos() (+17 more)

### Community 101 - "destinos.js"
Cohesion: 0.16
Nodes (26): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), crearAzar(), distanciaKm(), esParada() (+18 more)

### Community 102 - "plano.js"
Cohesion: 0.15
Nodes (18): ANCHO, anilloAPath(), bonito(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO, crearMiniMapa(), crearRepartidor() (+10 more)

### Community 103 - "camino-mirador.test.mjs"
Cohesion: 0.17
Nodes (9): puntoEnAnillo(), m4, suave(), v3, anillosReales, cerca(), mapa, revisarTriangulacion() (+1 more)

### Community 104 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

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
Cohesion: 0.23
Nodes (17): El camino por México (dic 2026), esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num() (+9 more)

### Community 109 - "4. Contratos de los módulos"
Cohesion: 0.13
Nodes (16): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1), 4.4 `render.js` (A2) — renderer WebGL propio (+8 more)

### Community 110 - "unir"
Cohesion: 0.19
Nodes (46): Faro del Comercio y Cristo de las Noas con más detalle (dic 2026), reconstruirEmblemas(), caja(), cilindro(), esfera(), unir(), cactus(), angel() (+38 more)

### Community 111 - "Fiesta con mariachi: música, instrumentos y bailes"
Cohesion: 0.33
Nodes (15): aAltura(), azar(), frondoso(), hojaPalma(), matorral(), nivel(), palma(), pino() (+7 more)

### Community 112 - "montar"
Cohesion: 0.13
Nodes (41): confeti(), convivencia(), siguienteNivel(), actividad(), avisar(), darInsignia(), evento(), ganarXP() (+33 more)

### Community 113 - "glosario.js"
Cohesion: 0.24
Nodes (14): anotar(), buscar(), cargar(), cargarBiblico(), cerrarGlosa(), iniciarGlosario(), mostrar(), palabraEn() (+6 more)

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

### Community 120 - "qa-loteria-cache.mjs"
Cohesion: 0.22
Nodes (7): { chromium }, errores, estado, fallas, R, srv, T

### Community 121 - "guion-pdf.mjs"
Cohesion: 0.33
Nodes (5): {chromium}, DOCS, esc(), fmt(), md

### Community 123 - "enFrases"
Cohesion: 0.50
Nodes (5): Recetas por región, con su historia (fase 1, 27 nov), Revisión de riesgos de las historias (27 nov), enFrases(), oirHistoria(), textoHistoria()

### Community 124 - "tarjetasMision"
Cohesion: 0.31
Nodes (9): cercanos(), coordOk(), puntoCardinal(), ROSA, rumboEntre(), miradorHTML(), tarjetasMision(), nombreTipo() (+1 more)

### Community 125 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 126 - "habla.js"
Cohesion: 0.23
Nodes (13): cola, dividir(), escribir(), esperarTurno(), faltaParaHablar(), GESTO, hablar(), nodosDeTexto() (+5 more)

### Community 129 - "prueba.js"
Cohesion: 0.13
Nodes (31): historiaDe(), comillas(), ejerciciosDeCapitulo(), otros(), armarPrueba(), distintos(), estrellasDe(), NOTA_MINIMA (+23 more)

### Community 132 - "juegos-calle.test.mjs"
Cohesion: 0.42
Nodes (10): Giroscopio de «Mirar alrededor»: de pie, reclinado y acostado (dic 2026), clamp(), abrirVisor(), diferenciaRumbo(), direccionSol(), gradosPorPixel(), inclinacionInicial(), norm360() (+2 more)

### Community 134 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 135 - "qa-primera-vez.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 140 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 141 - "Cómo extender la app (estructura lista para crecer)"
Cohesion: 0.33
Nodes (5): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios

### Community 145 - "vistas/rondas.js"
Cohesion: 0.16
Nodes (22): Jarabe Tapatío y motor por secciones, Etapa 3: rondas (`#/rondas`), Probar en local, ctxDe(), sonidoActivo(), rondas(), unidadesPorCompas(), boton() (+14 more)

## Knowledge Gaps
- **10 isolated node(s):** `./js/oido-propio.js`, `./vistas/pelicula.js`, `./js/cuenta.js`, `./js/audio.js`, `INSIGNIAS` (+5 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1268 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `prueba.js`, `vistas/rondas.js`, `montarUI`, `escena.js`, `vistas/juntos.js`, `ejercicios.js`, `cuenta.js`, `onboarding.js`, `permisos.js`, `montarPlano`, `escrituras.test.mjs`, `pj`, `receta.js`, `permisos.js`, `qa-loteria-familia.mjs`, `mundo.js`, `camino/ui.js`, `estado`, `montarEscena`, `vistas/fiesta.js`, `hablar.js`, `actualizar.js`, `plano.js`, `vistas/pelicula.js`, `montar`, `glosario.js`, `vozActiva`, `tarjetasMision`, `habla.js`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `montarUI()` (e.g. with `abrirViaje()` and `actualizar()`) actually correct?**
  _`montarUI()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/oido-propio.js`, `./vistas/pelicula.js`, `./js/cuenta.js` to the rest of the system?**
  _10 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `ejercicios.js`, `juegos-calle.test.mjs`, `Granma Sazón`, `gen-personajes.mjs`, `Cuentos de Granma (27 nov)`, `pj`, `enFrases`, `Recordatorio diario con servidor propio (26 nov)`, `Voz de los abuelos`, `unir`, `vistas/rondas.js`, `Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)`, `voz.js`, `pj`, `vistas/fiesta.js`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `unir` be split into smaller, more focused modules?**
  _Cohesion score 0.09805735430157261 - nodes in this community are weakly interconnected._
- **Why does `montarPlano()` connect `montarPlano` to `mundo.js`, `crearJuego`, `plano.js`, `u`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._