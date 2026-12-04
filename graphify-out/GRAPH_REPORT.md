# Graph Report - granma-sazon  (2026-12-04)

## Corpus Check
- 253 files · ~617,806 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 3, .css 3, .webmanifest 1)

## Summary
- 2906 nodes · 7802 edges · 134 communities (126 shown, 8 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 244 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `11c26a5d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- avisos.test.mjs
- mirador.js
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
- contenido.test.mjs
- mallas.js
- ref_node_module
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
- pj
- hablar.js
- qa-historia1.mjs
- montarPlano
- loteria/[[ruta]].js
- Recordatorio diario: cómo está armado
- qa-paquete-viejo.mjs
- pj
- qa-loteria.mjs
- rondas.test.mjs
- vistas/fiesta.js
- juntos.test.mjs
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- voz.js
- vistas/loteria.js
- ui.js
- glosario-faltan.mjs
- qa-loteria-familia.mjs
- mundo.js
- ref_node_http
- camino-destinos-datos.test.mjs
- qa-fiesta.mjs
- Granma Sazón
- ../js/state.js?pestanaB
- Jugar juntos: patrimonio de juegos y convivencia
- audio.test.mjs
- qa-cocina.mjs
- permisos.js
- montarEscena
- emblemas.js
- Créditos y procedencia de Granma Sazón
- crearRenderer
- qa-camino.mjs
- qa-rondas.mjs
- voz-granma.test.mjs
- camino-juego.test.mjs
- js/personajes.js
- crearCamara
- onboarding.js
- camino-mundo.test.mjs
- ref_node_assert
- qa-juegos.mjs
- vistas/fiesta.js
- validar-camino.mjs
- preguntas.js
- cuenta/[[ruta]].js
- ref_node_http
- glosario.js
- camino-camara.test.mjs
- publicar-pages.mjs
- qa-cocina-paginas.mjs
- crearJuego
- destinos.js
- qa-actualizar.mjs
- camino-mallas.test.mjs
- vistas/rondas.js
- vistas/pelicula.js
- camino-preguntas.test.mjs
- SPEC · El camino por México (mapa 3D jugable)
- mezcla.js
- 4. Contratos de los módulos
- monumentos.js
- ref_node_fs
- loteria.test.mjs
- mezclar
- camino-contenido.test.mjs
- camino-mirador.test.mjs
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- camino-persistencia.test.mjs
- armarCamino
- 8. Destinos por interés: navegar a cualquier ciudad o pueblo (pedido del dueño, dic 2026)
- cuentas.test.mjs
- u
- juegos-calle.test.mjs
- animaciones/fiesta.js
- esfera
- actualizar.js
- Cómo extender la app (estructura lista para crecer)
- datos.js
- coloquial.js
- constancia.js
- ponerEscena
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos

## God Nodes (most connected - your core abstractions)
1. `u()` - 192 edges
2. `esc()` - 144 edges
3. `../js/state.js?pestanaB` - 102 edges
4. `estado()` - 91 edges
5. `montarUI()` - 88 edges
6. `pj()` - 87 edges
7. `guardar()` - 80 edges
8. `nat()` - 80 edges
9. `Cambios frente al SPEC original` - 62 edges
10. `jugar()` - 61 edges

## Surprising Connections (you probably didn't know these)
- `4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo` --references--> `armarMision()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/preguntas.js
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

## Communities (134 total, 8 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.14
Nodes (23): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+15 more)

### Community 1 - "mirador.js"
Cohesion: 0.16
Nodes (37): arbol(), muelle(), pino(), caja(), cilindro(), unir(), abanico(), arbusto() (+29 more)

### Community 2 - "js/descargas.js"
Cohesion: 0.16
Nodes (31): instalar(), paquetes(), activos, alProgreso(), bajarArchivo(), borrar(), bus, descargar() (+23 more)

### Community 3 - "build.mjs"
Cohesion: 0.06
Nodes (33): audioFiles, audios, bibliaFiles, capas(), esc(), fuente(), glos(), hash (+25 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "montarUI"
Cohesion: 0.12
Nodes (47): ahoraMs(), montarUI(), abrirAyuda(), abrirHoja(), abrirMirador(), abrirPostal(), abrirViaje(), aceptarViaje() (+39 more)

### Community 7 - "provider.js"
Cohesion: 0.12
Nodes (20): BibleProvider, FLAGS, PROXY_URL, versionesDe(), versionPorId(), libros(), LocalPublicDomain, parsearReferencia() (+12 more)

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.09
Nodes (35): Granma cocinando: una escena para cada paso de cada receta (dic 2026), Granma nueva: más llenita y más tierna (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), accionDePaso(), brazoD(), brazoI(), cuenco(), ESCENAS (+27 more)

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
Nodes (48): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026), Dominio propio: granmasazon.app (26 nov) (+40 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "contenido.test.mjs"
Cohesion: 0.09
Nodes (24): calificar(), cargarLibreria(), clave(), conTope(), distancia(), escucharPropio(), GRUPOS, modelos (+16 more)

### Community 21 - "mallas.js"
Cohesion: 0.18
Nodes (22): Acum, aRGB(), armar(), cinta(), conteos(), cuad(), dim(), ent() (+14 more)

### Community 22 - "ref_node_module"
Cohesion: 0.08
Nodes (19): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ, {chromium} (+11 more)

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "audio.js"
Cohesion: 0.16
Nodes (18): cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), fundido(), sfx(), soltar(), sonidoActivo() (+10 more)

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
Cohesion: 0.06
Nodes (23): errores, fallas, librosDistintos, RAIZ, srv, TIPOS, n(), R (+15 more)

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
Cohesion: 0.16
Nodes (34): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), BORRADO_MS, jugar(), borrarLuego(), delegado(), estadoDi() (+26 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "montar"
Cohesion: 0.20
Nodes (22): convivencia(), cartaEn(), siguienteNivel(), yaSalio(), api(), montar(), celebrar(), crear() (+14 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.19
Nodes (20): El camino por México (dic 2026), aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle() (+12 more)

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
Cohesion: 0.15
Nodes (36): botonWhatsApp(), coloquial(), hablar(), actividad(), avisar(), darInsignia(), evento(), ganarXP() (+28 more)

### Community 46 - "hablar.js"
Cohesion: 0.23
Nodes (15): historia(), historia2(), historia3(), historia4(), hablarPausado(), armarEscucha(), material(), MODOS (+7 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.08
Nodes (57): ANCHO, anclarZoom(), anilloAPath(), bonito(), clamp(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO (+49 more)

### Community 49 - "loteria/[[ruta]].js"
Cohesion: 0.20
Nodes (18): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+10 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 55 - "pj"
Cohesion: 0.15
Nodes (39): confeti(), lluviaTortillas(), pantalla(), historiaDe(), vibrar(), pj(), fiesta(), porra() (+31 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.12
Nodes (29): Etapa 4 descartada y melodías de las rondas afinadas (dic 2026), hz(), MAESTRO, notasDelAcorde(), TONADAS, choques(), clase(), clasesDelAcorde() (+21 more)

### Community 58 - "vistas/fiesta.js"
Cohesion: 0.17
Nodes (26): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario() (+18 more)

### Community 59 - "juntos.test.mjs"
Cohesion: 0.06
Nodes (56): enlaceWhatsApp(), urlApp(), CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica (+48 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "voz.js"
Cohesion: 0.10
Nodes (38): La película de Granma: arreglos de la revisión independiente (dic 2026), La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), alternarVoz(), cola, dividir(), escribir(), esperarTurno(), faltaParaHablar() (+30 more)

### Community 63 - "vistas/loteria.js"
Cohesion: 0.24
Nodes (18): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+10 more)

### Community 64 - "ui.js"
Cohesion: 0.08
Nodes (54): puntoCardinal(), alternarInteres(), alternarZona(), ANCHO_LATERAL, armarTarjetas(), bonito(), cero(), cicloEnfoque() (+46 more)

### Community 65 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 66 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 67 - "mundo.js"
Cohesion: 0.06
Nodes (41): 1. Reglas duras del repo (aplican a todo), emblemaDe(), ambienteDe(), ANCHO, azar(), celdaDe(), CLAVES, componentes() (+33 more)

### Community 68 - "ref_node_http"
Cohesion: 0.11
Nodes (14): ROPAS, ./assets/animaciones/index.js, { chromium }, errores, fallas, R, srv, T (+6 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.08
Nodes (40): 4.7 `mundo.js` (A3), crearProyector(), E, estadoEn(), m(), t(), ALCOHOL, ALCOHOL_EXACTO (+32 more)

### Community 70 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "../js/state.js?pestanaB"
Cohesion: 0.10
Nodes (40): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+32 more)

### Community 73 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.20
Nodes (9): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1) (+1 more)

### Community 74 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.10
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 76 - "permisos.js"
Cohesion: 0.18
Nodes (27): versionInstalada(), conectarPermisos(), pintar(), esIOS(), faltaAlgo(), instalada(), permisoAvisos(), permisoMicro() (+19 more)

### Community 77 - "montarEscena"
Cohesion: 0.09
Nodes (39): proyectarConMatriz(), ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose() (+31 more)

### Community 78 - "emblemas.js"
Cohesion: 0.13
Nodes (28): arco(), ave(), bola(), cajaDe(), casa(), disco(), dosAguas(), emblema() (+20 more)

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

### Community 83 - "voz-granma.test.mjs"
Cohesion: 0.09
Nodes (22): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+14 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (24): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), RADIO_AVISO, RADIO_PARADA, textos() (+16 more)

### Community 85 - "js/personajes.js"
Cohesion: 0.22
Nodes (10): juegosCalle(), ALT, ANTIGUOS, ESTADOS, estadoValido(), rutaPj(), cuerpo(), lista() (+2 more)

### Community 86 - "crearCamara"
Cohesion: 0.16
Nodes (31): ahora(), crearCamara(), acercarMapa(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar() (+23 more)

### Community 87 - "onboarding.js"
Cohesion: 0.20
Nodes (18): hilo(), logoVapor(), AVISO(), avisoHTML(), falta(), lista(), RESPONSABLE, resumen() (+10 more)

### Community 88 - "camino-mundo.test.mjs"
Cohesion: 0.08
Nodes (21): EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, ACCESORIOS, ALTURA, RADIO_PARADA, aMundo() (+13 more)

### Community 89 - "ref_node_assert"
Cohesion: 0.17
Nodes (10): Recetas por región, con su historia (fase 1, 27 nov), Revisión de riesgos de las historias (27 nov), enFrases(), oirHistoria(), textoHistoria(), huella(), leer(), { paquetes } (+2 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.15
Nodes (29): actualizar(), alcanza(), arco(), avance(), bandolon(), CUERPOS, desbloqueadas(), flor() (+21 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.18
Nodes (14): ALCANCES, ALCOHOL, bil(), ESCENAS_MIRADOR, faltaTexto(), FEO, frases(), MARCAS (+6 more)

### Community 93 - "preguntas.js"
Cohesion: 0.23
Nodes (23): mezclarCon(), normalizarTexto(), algunoParecido(), armarComer(), armarOpciones(), armarPalabras(), armarVisitar(), bil() (+15 more)

### Community 94 - "cuenta/[[ruta]].js"
Cohesion: 0.20
Nodes (17): atender(), cookie(), deB64u(), DIAS_SESION, EMISORES, hex(), json(), leerCookie() (+9 more)

### Community 95 - "ref_node_http"
Cohesion: 0.09
Nodes (16): B, formas, G, RAIZ, { chromium }, errores, estado, fallas (+8 more)

### Community 96 - "glosario.js"
Cohesion: 0.24
Nodes (14): anotar(), buscar(), cargar(), cargarBiblico(), cerrarGlosa(), iniciarGlosario(), mostrar(), palabraEn() (+6 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.11
Nodes (19): armar(), matrices(), proyectar(), DIST_MAX, DIST_MIN, factorAspecto(), FOV_BASE, matrizVista() (+11 more)

### Community 98 - "publicar-pages.mjs"
Cohesion: 0.12
Nodes (13): huellas(), RAIZ, VERSIONES_PD, andar(), DIST, fuera, grandes, INCLUIR (+5 more)

### Community 99 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 100 - "crearJuego"
Cohesion: 0.14
Nodes (25): 4.14 `vistas/camino.js` (A4b), 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos() (+17 more)

### Community 101 - "destinos.js"
Cohesion: 0.18
Nodes (22): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), distanciaKm(), esParada(), ESTADOS_POR_ZONA (+14 more)

### Community 102 - "qa-actualizar.mjs"
Cohesion: 0.22
Nodes (8): errores, estado, fallas, ok(), R, srv, TIPOS, version()

### Community 103 - "camino-mallas.test.mjs"
Cohesion: 0.09
Nodes (26): puntoEnAnillo(), color, lerp(), m4, suave(), v3, areaConSigno(), revisar() (+18 more)

### Community 104 - "vistas/rondas.js"
Cohesion: 0.19
Nodes (19): Etapa 3: rondas (`#/rondas`), Probar en local, rondas(), unidadesPorCompas(), boton(), pivote(), puntada(), rizo() (+11 more)

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.18
Nodes (32): ACCIONES, vozActiva(), accionDe(), anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal() (+24 more)

### Community 106 - "camino-preguntas.test.mjs"
Cohesion: 0.11
Nodes (18): crearAzar(), semillaNum(), armarMision(), MISIONES, PREGUNTAS_POR_MISION, CDM, GDL, LAP (+10 more)

### Community 107 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.20
Nodes (9): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), 9. Mejoras del mapa (pedido del dueño, dic 2026), Formato de malla (todos los módulos lo usan), SPEC · El camino por México (mapa 3D jugable) (+1 more)

### Community 108 - "mezcla.js"
Cohesion: 0.33
Nodes (14): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num(), pad() (+6 more)

### Community 109 - "4. Contratos de los módulos"
Cohesion: 0.13
Nodes (16): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1), 4.4 `render.js` (A2) — renderer WebGL propio (+8 more)

### Community 110 - "monumentos.js"
Cohesion: 0.38
Nodes (12): angel(), arbolito(), BRILLO_AGUA, BRILLO_CONCRETO, CONSTRUCTORES, cristoNoas(), hueso(), lamina() (+4 more)

### Community 111 - "ref_node_fs"
Cohesion: 0.16
Nodes (6): RAIZ, SALIDA, consejos, lista, historia, PALABRAS_INTERES

### Community 112 - "loteria.test.mjs"
Cohesion: 0.16
Nodes (14): ORIGEN, VIDA_MS, armarPartida(), azar(), barajar(), casillasDe(), cumple(), GRACIA (+6 more)

### Community 113 - "mezclar"
Cohesion: 0.31
Nodes (10): comillas(), ejerciciosDeCapitulo(), otros(), armarPrueba(), distintos(), NOTA_MINIMA, repartir(), tamanoPrueba() (+2 more)

### Community 114 - "camino-contenido.test.mjs"
Cohesion: 0.20
Nodes (8): cargarContexto(), camino, destinos, mapa, R, recetas, ruta, cargarReales()

### Community 115 - "camino-mirador.test.mjs"
Cohesion: 0.14
Nodes (20): cercanos(), coordOk(), ROSA, rumboEntre(), validar(), ESCENAS, rumboDe(), SECTORES (+12 more)

### Community 116 - "Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)"
Cohesion: 0.67
Nodes (3): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

### Community 117 - "camino-persistencia.test.mjs"
Cohesion: 0.14
Nodes (9): MISIONES, datos, IDS, juegoDe(), mem, mundo, oyentes, puts (+1 more)

### Community 118 - "armarCamino"
Cohesion: 0.40
Nodes (6): 10. «Mirar alrededor»: vista 360 dibujada y km en línea recta (pedido del dueño, dic 2026), 5. Juego: reglas, Forma de `data/camino.json` (la arma `armarCamino` de `scripts/validar-camino.mjs`; hasta que exista, las pruebas la arman con esa función), armarCamino(), leerContenido(), validarMirador()

### Community 119 - "8. Destinos por interés: navegar a cualquier ciudad o pueblo (pedido del dueño, dic 2026)"
Cohesion: 0.33
Nodes (6): 8.1 Qué se agrega, 8.2 Taxonomías (fijas; las usan los datos, la lógica y la interfaz), 8.3 Navegador «Elige tu destino» (interfaz, A4b), 8.4 Lógica pura: `js/camino/destinos.js` (A4a, sin DOM, probada en Node), 8.5 Datos de los destinos, 8. Destinos por interés: navegar a cualquier ciudad o pueblo (pedido del dueño, dic 2026)

### Community 120 - "cuentas.test.mjs"
Cohesion: 0.22
Nodes (5): ORIGEN, b64u(), google(), NONCE, RAIZ

### Community 121 - "u"
Cohesion: 0.15
Nodes (35): bilHTML(), CHIP(), estrellasHTML(), fechaCorta(), abrirDestinos(), accesoriosNuevosHTML(), cabeceraPostal(), chipsHTML() (+27 more)

### Community 122 - "juegos-calle.test.mjs"
Cohesion: 0.20
Nodes (7): APUESTA, CULPA, D, FEO, IDS, R, textos

### Community 123 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 124 - "esfera"
Cohesion: 0.44
Nodes (9): transformar(), accesorio(), colorPiel(), crearMonito(), peinadoDe(), pon(), ROPA, sombreado() (+1 more)

### Community 125 - "actualizar.js"
Cohesion: 0.57
Nodes (6): aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), vigilarActualizaciones()

### Community 126 - "Cómo extender la app (estructura lista para crecer)"
Cohesion: 0.33
Nodes (5): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios

### Community 127 - "datos.js"
Cohesion: 0.12
Nodes (36): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), soltarMundo(), camino(), cargarJSON(), CARGAS, consejos(), cotorreos(), historiaN() (+28 more)

### Community 128 - "coloquial.js"
Cohesion: 0.40
Nodes (5): CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO

### Community 129 - "constancia.js"
Cohesion: 0.67
Nodes (3): C, cargarImg(), generarConstancia()

### Community 130 - "ponerEscena"
Cohesion: 0.67
Nodes (3): ajustarMargenes(), alCuadro(), ponerEscena()

## Knowledge Gaps
- **5 isolated node(s):** `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1163 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `coloquial.js`, `ponerEscena`, `js/descargas.js`, `montarUI`, `provider.js`, `Cambios frente al SPEC original`, `ejercicios.js`, `montar`, `cuenta.js`, `pj`, `hablar.js`, `montarPlano`, `pj`, `vistas/fiesta.js`, `juntos.test.mjs`, `voz.js`, `vistas/loteria.js`, `ui.js`, `../js/state.js?pestanaB`, `permisos.js`, `montarEscena`, `js/personajes.js`, `onboarding.js`, `vistas/fiesta.js`, `glosario.js`, `vistas/rondas.js`, `vistas/pelicula.js`, `mezclar`, `actualizar.js`, `datos.js`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `montarUI()` (e.g. with `abrirViaje()` and `actualizar()`) actually correct?**
  _`montarUI()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.1396011396011396 - nodes in this community are weakly interconnected._
- **Why does `../js/state.js?pestanaB` connect `../js/state.js?pestanaB` to `coloquial.js`, `js/descargas.js`, `contenido.test.mjs`, `audio.js`, `ejercicios.js`, `cuenta.js`, `pj`, `hablar.js`, `montarPlano`, `pj`, `vistas/fiesta.js`, `juntos.test.mjs`, `voz.js`, `vistas/loteria.js`, `ui.js`, `audio.test.mjs`, `permisos.js`, `montarEscena`, `js/personajes.js`, `onboarding.js`, `glosario.js`, `vistas/rondas.js`, `vistas/pelicula.js`, `mezcla.js`, `camino-persistencia.test.mjs`, `u`, `actualizar.js`, `datos.js`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `build.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.05757575757575758 - nodes in this community are weakly interconnected._
- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `ref_node_assert`, `ejercicios.js`, `Granma Sazón`, `Cuentos de Granma (27 nov)`, `gen-personajes.mjs`, `Recordatorio diario con servidor propio (26 nov)`, `Voz de los abuelos`, `Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)`, `rondas.test.mjs`, `vistas/fiesta.js`, `voz.js`, `datos.js`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._