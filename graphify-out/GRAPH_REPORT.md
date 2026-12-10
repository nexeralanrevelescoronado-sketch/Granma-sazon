# Graph Report - granma-sazon  (2026-12-10)

## Corpus Check
- 304 files · ~824,910 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .css 5, (none) 3, .webmanifest 1)

## Summary
- 3631 nodes · 9890 edges · 153 communities (143 shown, 10 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 359 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5f8ae875`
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
- app.js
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
- estado
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 51 frases para grabar
- carretera.js
- permisos.js
- qa-historia1.mjs
- montarPlano
- manejo.js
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
- loteria/[[ruta]].js
- loteria.test.mjs
- camino.js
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
- manejo-trafico.test.mjs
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
- leccion.js
- qa-camino-pueblos.mjs
- camino-camara.test.mjs
- verificar-originales.mjs
- SPEC · El camino por México (mapa 3D jugable)
- crearJuego
- destinos.js
- armarMundo
- camino-mundo.test.mjs
- qa-cocina-paginas.mjs
- vistas/pelicula.js
- camino-ritmo.test.mjs
- 4. Contratos de los módulos
- mezcla.js
- index.js
- unir
- crearArbitroCarretera
- voz.js
- crearTrafico
- ref_node_fs
- contenido.test.mjs
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- camino-persistencia.test.mjs
- validar-escrituras.mjs
- Jugar juntos: patrimonio de juegos y convivencia
- ciudad.js
- escrituras.js
- manejo/escena.js
- receta-historia-voz.test.mjs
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
- mirador-vista.js
- musica.js
- vistas/rondas.js
- qa-manejo.mjs
- qa-manejo-carretera.mjs
- armarCamino
- camino-contenido.test.mjs
- guion-pdf.mjs
- svgRemendin
- distancias.js

## God Nodes (most connected - your core abstractions)
1. `u()` - 219 edges
2. `esc()` - 155 edges
3. `../js/state.js?pestanaB` - 107 edges
4. `montarUI()` - 93 edges
5. `estado()` - 93 edges
6. `pj()` - 89 edges
7. `unir()` - 88 edges
8. `nat()` - 85 edges
9. `guardar()` - 84 edges
10. `Cambios frente al SPEC original` - 80 edges

## Surprising Connections (you probably didn't know these)
- `El Camino de las Escrituras: la Biblia entera sobre su mapa (dic 2026)` --references--> `crearCamara()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/camino/camara.js
- `4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo` --references--> `armarMision()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/preguntas.js
- `4.4 `render.js` (A2) — renderer WebGL propio` --references--> `dibujar()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/render.js
- `Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)` --references--> `recetas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego)` --references--> `svgPersonaje()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/mipersonaje.js

## Import Cycles
- None detected.

## Communities (153 total, 10 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "unir"
Cohesion: 0.10
Nodes (45): emblemaDe(), caja(), abanico(), arbusto(), armarMirador(), azar(), barandal(), BARRANCA (+37 more)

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
Cohesion: 0.12
Nodes (53): bilHTML(), CHIP(), estrellasHTML(), infoDe(), abrirAyuda(), accesoriosNuevosHTML(), botonReto(), cabeceraPostal() (+45 more)

### Community 7 - "provider.js"
Cohesion: 0.11
Nodes (19): BibleProvider, FLAGS, PROXY_URL, versionesDe(), versionPorId(), libros(), LocalPublicDomain, parsearReferencia() (+11 more)

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.08
Nodes (36): Granma cocinando: una escena para cada paso de cada receta (dic 2026), Granma nueva: más llenita y más tierna (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), accionDePaso(), brazoD(), brazoI(), cuenco(), ESCENAS (+28 more)

### Community 9 - "publicar.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, jobs, publicar, name, on, push (+12 more)

### Community 10 - "app.js"
Cohesion: 0.09
Nodes (35): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+27 more)

### Community 12 - "mapa-escrituras.mjs"
Cohesion: 0.08
Nodes (18): aMar, arcos, aristas, aTierra, CAJA, campo, COLS, FILAS (+10 more)

### Community 13 - "qa-animaciones.mjs"
Cohesion: 0.07
Nodes (21): ./assets/animaciones/index.js, ejs, errores, fallas, hist, malas, nom, pal (+13 more)

### Community 14 - "scripts"
Cohesion: 0.09
Nodes (22): description, engines, node, name, private, scripts, biblia, build (+14 more)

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
Nodes (21): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, HOMBRO, lentes (+13 more)

### Community 20 - "montarUI"
Cohesion: 0.10
Nodes (55): ahoraMs(), montarUI(), abrirDestinos(), abrirHoja(), abrirMirador(), abrirPostal(), abrirViaje(), aceptarViaje() (+47 more)

### Community 21 - "mallas.js"
Cohesion: 0.10
Nodes (43): 2.3 Lo que devuelve, Acum, aRGB(), armar(), cinta(), color, conteos(), cuad() (+35 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "escena.js"
Cohesion: 0.09
Nodes (35): ahora(), ANCHOS, BANCA, COLOR_ORO, COLOR_TENUE, CORTES, difAng(), ESCALA_LUGAR (+27 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.08
Nodes (23): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+15 more)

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
Cohesion: 0.16
Nodes (35): confetiMexicano(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), BORRADO_MS, jugar(), borrarLuego(), delegado(), estadoDi(), mejorarOido() (+27 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.20
Nodes (9): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: si es de internet o de IA, se avisa que puede tener errores, Regla permanente: todo va en granmasazon.app (+1 more)

### Community 38 - "ref_node_module"
Cohesion: 0.05
Nodes (29): errores, fallas, librosDistintos, RAIZ, srv, TIPOS, { chromium }, errores (+21 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "estado"
Cohesion: 0.14
Nodes (34): El camino por México (dic 2026), leerVolumenes(), limitar(), ponerVolumen(), VERSIONES, C, cargarImg(), generarConstancia() (+26 more)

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

### Community 45 - "carretera.js"
Cohesion: 0.05
Nodes (81): 1. Piezas y quién las escribe, 2.1 Trazo, 2.2 Sección, 2.4 Pruebas (`test/manejo-carretera.test.mjs`), 2. `js/manejo/carretera.js` (ayudante 1), 3.1 `fisica.js`: piso fuera del asfalto, 3.2 `js/manejo/reglas-carretera.js`, 3.3 `js/manejo/trafico.js` (+73 more)

### Community 46 - "permisos.js"
Cohesion: 0.12
Nodes (35): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), activos, alProgreso() (+27 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.08
Nodes (57): ANCHO, anclarZoom(), anilloAPath(), bonito(), clamp(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO (+49 more)

### Community 49 - "manejo.js"
Cohesion: 0.10
Nodes (35): SinDescargar, BAJA, costaDe(), hayCarretera(), lugaresManejo(), MAR_POR_ESTADO, MAR_POR_LUGAR, MAR_POR_ZONA (+27 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "escrituras.test.mjs"
Cohesion: 0.12
Nodes (24): aGeo(), aMundo(), ANCHO, CAJA, FALLA, FONDO, kmEntre(), KX (+16 more)

### Community 55 - "qa-paquete-viejo.mjs"
Cohesion: 0.07
Nodes (21): errores, estado, RAIZ, srv, TIPOS, n(), R, srv (+13 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.12
Nodes (29): Etapa 4 descartada y melodías de las rondas afinadas (dic 2026), Jarabe Tapatío y motor por secciones, hz(), notasDelAcorde(), unidadesPorCompas(), choques(), clase(), clasesDelAcorde() (+21 more)

### Community 58 - "../js/state.js?pestanaB"
Cohesion: 0.12
Nodes (27): red(), CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO, avisar(), actualizar() (+19 more)

### Community 59 - "datos.js"
Cohesion: 0.10
Nodes (35): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), cargarJSON(), CARGAS, consejos(), cotorreos(), historia(), historia2(), historia3() (+27 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.06
Nodes (20): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+12 more)

### Community 62 - "mates.js"
Cohesion: 0.12
Nodes (16): m4, suave(), v3, casa(), COLORES, mallaBanderin(), mallaBarca(), mallaLugar() (+8 more)

### Community 63 - "loteria/[[ruta]].js"
Cohesion: 0.20
Nodes (18): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+10 more)

### Community 64 - "loteria.test.mjs"
Cohesion: 0.16
Nodes (14): ORIGEN, VIDA_MS, armarPartida(), azar(), barajar(), casillasDe(), cumple(), GRACIA (+6 more)

### Community 65 - "camino.js"
Cohesion: 0.26
Nodes (14): 4.14 `vistas/camino.js` (A4b), mundoEnMemoria(), pararReloj(), soltarMundo(), camino(), mapaMexico(), cargarCSS(), horaDelDia() (+6 more)

### Community 66 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 67 - "mundo.js"
Cohesion: 0.07
Nodes (39): crearProyector(), E, m(), puntoEnAnillo(), t(), ambienteDe(), azar(), celdaDe() (+31 more)

### Community 68 - "camino/ui.js"
Cohesion: 0.08
Nodes (55): puntoCardinal(), alternarInteres(), alternarZona(), ANCHO_LATERAL, armarTarjetas(), bonito(), cero(), cicloEnfoque() (+47 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.08
Nodes (36): INTERESES, ZONAS, ALCOHOL, ALCOHOL_EXACTO, ARCHIVO_DESTINOS, CAMPOS, cargarContexto(), coma() (+28 more)

### Community 70 - "contenido.test.mjs"
Cohesion: 0.11
Nodes (11): huellas(), RAIZ, VERSIONES_PD, consejos, cotorreos, historia, json(), leer() (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "receta.js"
Cohesion: 0.21
Nodes (20): alternar(), nuevo(), reiniciar(), restante(), revisar(), timers, toast(), mmss() (+12 more)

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
Cohesion: 0.05
Nodes (38): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+30 more)

### Community 77 - "montarEscena"
Cohesion: 0.10
Nodes (36): proyectarConMatriz(), ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose() (+28 more)

### Community 78 - "manejo-trafico.test.mjs"
Cohesion: 0.17
Nodes (7): MEDIDAS, carreteraFalsa(), clamp(), en(), jugadorMovil(), j, via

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

### Community 83 - "recordatorios.js"
Cohesion: 0.09
Nodes (52): aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), versionInstalada(), vigilarActualizaciones(), avisosDisponibles() (+44 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (24): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), RADIO_AVISO, RADIO_PARADA, textos() (+16 more)

### Community 85 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 86 - "crearCamara"
Cohesion: 0.16
Nodes (31): ahora(), crearCamara(), acercarMapa(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar() (+23 more)

### Community 87 - "validar-pueblos.mjs"
Cohesion: 0.14
Nodes (15): 4.7 `mundo.js` (A3), estadoEn(), CAMPOS, MAX_PUEBLOS, norm(), PROHIBIDAS, R, SEP_PARADA (+7 more)

### Community 88 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 89 - "js/mipersonaje.js"
Cohesion: 0.14
Nodes (27): resumen(), resumen(), alcanza(), arco(), avance(), bandolon(), CUERPOS, flor() (+19 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.18
Nodes (24): El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario(), ESCENARIOS, FOCOS, fondo(), fondoFeria() (+16 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.16
Nodes (16): ALCANCES, ALCOHOL, bil(), cargarContexto(), ESCENAS_MIRADOR, faltaTexto(), FEO, frases() (+8 more)

### Community 93 - "preguntas.js"
Cohesion: 0.09
Nodes (45): mezclarCon(), normalizarTexto(), algunoParecido(), armarComer(), armarMision(), armarOpciones(), armarPalabras(), armarReto() (+37 more)

### Community 94 - "qa-oido-propio.mjs"
Cohesion: 0.09
Nodes (16): ./js/oido-propio.js, CAPT, { chromium }, ejs, errores, estado, fallas, hastaHablar() (+8 more)

### Community 95 - "leccion.js"
Cohesion: 0.13
Nodes (27): «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), pantalla(), comillas(), ejerciciosDeCapitulo(), otros(), armarPrueba(), distintos(), estrellasDe() (+19 more)

### Community 96 - "qa-camino-pueblos.mjs"
Cohesion: 0.15
Nodes (9): CAPT, { chromium }, fallas, GL, mundo, R, say, srv (+1 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.12
Nodes (19): encuadreMapa(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar(), extremosNdcY(), factorAspecto(), FOV_BASE, fovParaAspecto() (+11 more)

### Community 98 - "verificar-originales.mjs"
Cohesion: 0.14
Nodes (26): comprobar(), consHe(), esNT(), FINALES, formaEnAT(), griegoNT(), _he, hebreo() (+18 more)

### Community 99 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.12
Nodes (16): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), 8.1 Qué se agrega, 8.2 Taxonomías (fijas; las usan los datos, la lógica y la interfaz) (+8 more)

### Community 100 - "crearJuego"
Cohesion: 0.14
Nodes (25): 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+17 more)

### Community 101 - "destinos.js"
Cohesion: 0.19
Nodes (22): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), crearAzar(), distanciaKm(), esParada() (+14 more)

### Community 102 - "armarMundo"
Cohesion: 0.25
Nodes (14): lerp(), armarMundo(), altura(), aTierraFirme(), enLago(), islaEn(), sdfEn(), cajaDe() (+6 more)

### Community 103 - "camino-mundo.test.mjs"
Cohesion: 0.08
Nodes (30): EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, accesorio(), ACCESORIOS, ALTURA, colorPiel() (+22 more)

### Community 104 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.18
Nodes (33): ACCIONES, vozActiva(), accionDe(), anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal() (+25 more)

### Community 106 - "camino-ritmo.test.mjs"
Cohesion: 0.21
Nodes (8): hayMundoEnMemoria(), clamp(), crearGobernador(), crearRitmo(), fin(), azar(), contar(), R

### Community 107 - "4. Contratos de los módulos"
Cohesion: 0.13
Nodes (16): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1), 4.4 `render.js` (A2) — renderer WebGL propio (+8 more)

### Community 108 - "mezcla.js"
Cohesion: 0.35
Nodes (13): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num(), pad() (+5 more)

### Community 109 - "index.js"
Cohesion: 0.12
Nodes (27): iniciarAnimaciones(), darVida(), GESTOS, ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS (+19 more)

### Community 110 - "unir"
Cohesion: 0.16
Nodes (50): Faro del Comercio y Cristo de las Noas con más detalle (dic 2026), aAltura(), azar(), frondoso(), hojaPalma(), matorral(), nivel(), palma() (+42 more)

### Community 111 - "crearArbitroCarretera"
Cohesion: 0.30
Nodes (13): clamp(), crearArbitroCarretera(), avance(), evento(), limiteDeS(), limiteEn(), proy(), revisar() (+5 more)

### Community 112 - "voz.js"
Cohesion: 0.15
Nodes (23): La película de Granma: arreglos de la revisión independiente (dic 2026), La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decir(), decirPreferido() (+15 more)

### Community 113 - "crearTrafico"
Cohesion: 0.37
Nodes (13): azar(), clamp(), COLORES, crearTrafico(), colocar(), leerJugador(), paso(), perfil() (+5 more)

### Community 114 - "ref_node_fs"
Cohesion: 0.20
Nodes (7): ROPAS, { chromium }, errores, fallas, R, srv, T

### Community 115 - "contenido.test.mjs"
Cohesion: 0.22
Nodes (17): limpiar(), calificar(), cargarLibreria(), clave(), conTope(), distancia(), escucharPropio(), GRUPOS (+9 more)

### Community 116 - "Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)"
Cohesion: 0.67
Nodes (3): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

### Community 117 - "camino-persistencia.test.mjs"
Cohesion: 0.14
Nodes (9): MISIONES, datos, IDS, juegoDe(), mem, mundo, oyentes, puts (+1 more)

### Community 118 - "validar-escrituras.mjs"
Cohesion: 0.25
Nodes (10): armarEscrituras(), AVISO, bil(), CAJA, contiene(), IDIOMAS, J(), norm() (+2 more)

### Community 119 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.20
Nodes (9): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1) (+1 more)

### Community 120 - "ciudad.js"
Cohesion: 0.12
Nodes (23): arcoL(), C, c01(), cajaL(), Cons, crearRng(), cuadL(), discoL() (+15 more)

### Community 121 - "escrituras.js"
Cohesion: 0.21
Nodes (21): escrituras(), mapaEscrituras(), colocarLugares(), armarPlan(), capitulosDe(), diaDe(), guardarAvance(), lecturaDelDia() (+13 more)

### Community 122 - "manejo/escena.js"
Cohesion: 0.13
Nodes (27): alejarDeCajas(), crearCamaraManejo(), difAng(), fin(), FOV_EXTRA, FOV_PRIMERA, FOV_TERCERA, fovPara() (+19 more)

### Community 123 - "receta-historia-voz.test.mjs"
Cohesion: 0.28
Nodes (7): Recetas por región, con su historia (fase 1, 27 nov), Revisión de riesgos de las historias (27 nov), enFrases(), oirHistoria(), textoHistoria(), d, RAIZ

### Community 124 - "transformar"
Cohesion: 0.20
Nodes (15): 1. Reglas duras (las del repo), transformar(), mallaPluma(), c01(), camioneta(), COLORES, Cons, construirRueda() (+7 more)

### Community 125 - "vistas/loteria.js"
Cohesion: 0.24
Nodes (19): convivencia(), cartaEn(), siguienteNivel(), yaSalio(), api(), montar(), celebrar(), crear() (+11 more)

### Community 126 - "fisica.js"
Cohesion: 0.15
Nodes (19): cajaOk(), chocarUnaVez(), circulos(), crearEstado(), dentro(), kmh(), kTierra(), limpiar() (+11 more)

### Community 127 - "audio.js"
Cohesion: 0.21
Nodes (10): cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), sfx(), sonidoActivo(), VOLUMEN_POR_DEFECTO, crearMotor() (+2 more)

### Community 128 - "manejo/reglas.js"
Cohesion: 0.20
Nodes (14): CICLO, clamp(), colorSemaforo(), crearArbitro(), evento(), limiteEn(), revisar(), cruzaLinea() (+6 more)

### Community 129 - "pj"
Cohesion: 0.11
Nodes (59): confeti(), lluviaTortillas(), getPassage(), botonWhatsApp(), platicas(), ALT, ANTIGUOS, ESTADOS (+51 more)

### Community 132 - "habla.js"
Cohesion: 0.20
Nodes (16): alternarVoz(), cola, detenerHabla(), dividir(), escribir(), esperarTurno(), faltaParaHablar(), GESTO (+8 more)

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
Cohesion: 0.14
Nodes (10): APUESTA, CULPA, D, FEO, IDS, R, textos, huella() (+2 more)

### Community 142 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 143 - "mirador-vista.js"
Cohesion: 0.40
Nodes (9): Giroscopio de «Mirar alrededor»: de pie, reclinado y acostado (dic 2026), abrirVisor(), diferenciaRumbo(), direccionSol(), gradosPorPixel(), inclinacionInicial(), norm360(), suave() (+1 more)

### Community 144 - "musica.js"
Cohesion: 0.27
Nodes (8): ACORDES, armar(), leer(), MAESTRO, pico(), seccionesDe(), SEMI, VOCES

### Community 145 - "vistas/rondas.js"
Cohesion: 0.23
Nodes (17): Etapa 3: rondas (`#/rondas`), Probar en local, fundido(), soltar(), rondas(), parar(), tocar(), duracionDe() (+9 more)

### Community 146 - "qa-manejo.mjs"
Cohesion: 0.20
Nodes (8): CAPT, { chromium }, estadoApp, fallas, GL, R, srv, TIPOS

### Community 147 - "qa-manejo-carretera.mjs"
Cohesion: 0.20
Nodes (8): CAPT, { chromium }, estadoApp, fallas, GL, R, srv, TIPOS

### Community 148 - "armarCamino"
Cohesion: 0.25
Nodes (9): Reto de la vista 360 (dic 2026), 10. «Mirar alrededor»: vista 360 dibujada y km en línea recta (pedido del dueño, dic 2026), 11. Pueblos ligeros: muchos pueblos y playas en el mapa (pedido del dueño, dic 2026), 5. Juego: reglas, Forma de `data/camino.json` (la arma `armarCamino` de `scripts/validar-camino.mjs`; hasta que exista, las pruebas la arman con esa función), armarCamino(), textoDe(), validarMirador() (+1 more)

### Community 149 - "camino-contenido.test.mjs"
Cohesion: 0.25
Nodes (6): camino, destinos, mapa, R, recetas, ruta

### Community 150 - "guion-pdf.mjs"
Cohesion: 0.33
Nodes (5): {chromium}, DOCS, esc(), fmt(), md

### Community 151 - "svgRemendin"
Cohesion: 0.60
Nodes (5): boton(), pivote(), puntada(), rizo(), svgRemendin()

### Community 152 - "distancias.js"
Cohesion: 0.70
Nodes (4): cercanos(), coordOk(), ROSA, rumboEntre()

## Knowledge Gaps
- **5 isolated node(s):** `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1425 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `pj`, `habla.js`, `provider.js`, `app.js`, `vistas/rondas.js`, `montarUI`, `escena.js`, `vistas/juntos.js`, `ejercicios.js`, `estado`, `permisos.js`, `montarPlano`, `manejo.js`, `../js/state.js?pestanaB`, `datos.js`, `camino.js`, `camino/ui.js`, `receta.js`, `montarEscena`, `recordatorios.js`, `vistas/fiesta.js`, `leccion.js`, `vistas/pelicula.js`, `escrituras.js`, `vistas/loteria.js`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `montarUI()` (e.g. with `abrirViaje()` and `actualizar()`) actually correct?**
  _`montarUI()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `../js/state.js?pestanaB` connect `../js/state.js?pestanaB` to `pj`, `habla.js`, `u`, `provider.js`, `app.js`, `vistas/rondas.js`, `escena.js`, `vistas/juntos.js`, `ejercicios.js`, `estado`, `permisos.js`, `montarPlano`, `manejo.js`, `datos.js`, `camino.js`, `camino/ui.js`, `contenido.test.mjs`, `receta.js`, `audio.test.mjs`, `montarEscena`, `recordatorios.js`, `vistas/fiesta.js`, `preguntas.js`, `leccion.js`, `vistas/pelicula.js`, `mezcla.js`, `camino-persistencia.test.mjs`, `escrituras.js`, `audio.js`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Should `unir` be split into smaller, more focused modules?**
  _Cohesion score 0.10372340425531915 - nodes in this community are weakly interconnected._
- **Why does `montarEscena()` connect `montarEscena` to `camino.js`, `u`, `camino-ritmo.test.mjs`, `unir`, `crearRenderer`, `mallas.js`, `crearCamara`, `transformar`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._