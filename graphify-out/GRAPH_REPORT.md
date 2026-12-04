# Graph Report - granma-sazon  (2026-12-04)

## Corpus Check
- 252 files · ~614,503 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 3, .css 3, .webmanifest 1)

## Summary
- 2890 nodes · 7662 edges · 142 communities (127 shown, 15 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 240 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1ddc3e94`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- cuenta/[[ruta]].js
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
- qa-primera-vez.mjs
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
- pj
- hablar.js
- qa-historia1.mjs
- montarPlano
- loteria/[[ruta]].js
- Recordatorio diario: cómo está armado
- qa-paquete-viejo.mjs
- estado
- qa-loteria.mjs
- rondas.test.mjs
- vistas/fiesta.js
- vistas/juntos.js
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
- app.js
- Jugar juntos: patrimonio de juegos y convivencia
- audio.test.mjs
- qa-cocina.mjs
- nat
- montarEscena
- emblemas.js
- Créditos y procedencia de Granma Sazón
- crearRenderer
- qa-camino.mjs
- qa-rondas.mjs
- audios-granma.mjs
- camino-juego.test.mjs
- mezclar
- crearCamara
- qa-offline.mjs
- camino-mundo.test.mjs
- ref_node_assert
- qa-juegos.mjs
- vistas/fiesta.js
- validar-camino.mjs
- preguntas.js
- u
- ref_node_path
- svgCocina
- camino-camara.test.mjs
- contenido.test.mjs
- qa-cocina-paginas.mjs
- crearJuego
- destinos.js
- camino-mallas.test.mjs
- camino-mates.test.mjs
- vistas/rondas.js
- vistas/pelicula.js
- camino-preguntas.test.mjs
- SPEC · El camino por México (mapa 3D jugable)
- mezcla.js
- 4. Contratos de los módulos
- monumentos.js
- audios.mjs
- loteria.test.mjs
- ref_node_module
- camino-contenido.test.mjs
- mirador-vista.js
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- camino-persistencia.test.mjs
- armarCamino
- 8. Destinos por interés: navegar a cualquier ciudad o pueblo (pedido del dueño, dic 2026)
- habla.js
- listar
- audios-granma.mjs
- montar
- cotorreo.mjs
- j
- animaciones/fiesta.js
- datos.js
- tgt
- visibilidad.js
- lento.js
- qa-loteria-cache.mjs
- animaciones/mipersonaje.js
- ponerEscena
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- Recetas por región, con su historia (fase 1, 27 nov)
- avisos
- bus
- EN_FEMENINO
- MISIONES

## God Nodes (most connected - your core abstractions)
1. `u()` - 191 edges
2. `esc()` - 144 edges
3. `estado()` - 90 edges
4. `montarUI()` - 88 edges
5. `pj()` - 87 edges
6. `guardar()` - 79 edges
7. `nat()` - 79 edges
8. `Cambios frente al SPEC original` - 62 edges
9. `jugar()` - 61 edges
10. `$$` - 60 edges

## Surprising Connections (you probably didn't know these)
- `4.4 `render.js` (A2) — renderer WebGL propio` --references--> `dibujar()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/render.js
- `4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo` --references--> `armarMision()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/preguntas.js
- `4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego)` --references--> `svgPersonaje()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/mipersonaje.js
- `Jarabe Tapatío y motor por secciones` --references--> `unidadesPorCompas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/musica.js
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js

## Import Cycles
- None detected.

## Communities (142 total, 15 thin omitted)

### Community 0 - "cuenta/[[ruta]].js"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "mirador.js"
Cohesion: 0.11
Nodes (47): cercanos(), coordOk(), ROSA, rumboEntre(), reconstruirEmblemas(), cilindro(), unir(), validar() (+39 more)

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
Nodes (42): montarUI(), abrirHoja(), abrirMirador(), abrirPostal(), abrirViaje(), aceptarViaje(), actualizar(), actualizarHud() (+34 more)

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
Nodes (47): Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov), Catrina de fiesta (dic 2026), Dominio propio: granmasazon.app (26 nov) (+39 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "qa-primera-vez.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 21 - "mallas.js"
Cohesion: 0.18
Nodes (25): Acum, aRGB(), armar(), cinta(), cuad(), dim(), ent(), esfera() (+17 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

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
Cohesion: 0.07
Nodes (20): errores, estado, fallas, ok(), R, srv, TIPOS, version() (+12 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "index.js"
Cohesion: 0.24
Nodes (15): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+7 more)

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
Cohesion: 0.08
Nodes (61): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), leerVolumenes(), limitar(), ponerVolumen(), C, cargarImg() (+53 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.22
Nodes (8): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: todo va en granmasazon.app, Reglas del repo

### Community 38 - "montar"
Cohesion: 0.20
Nodes (23): convivencia(), cartaEn(), siguienteNivel(), yaSalio(), api(), montar(), celebrar(), crear() (+15 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "cuenta.js"
Cohesion: 0.25
Nodes (17): aleatorio(), bajarProgreso(), borrarCuenta(), configCuenta(), cuentaConectada(), desconectar(), entrarConGoogle(), paraLaCuenta() (+9 more)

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
Cohesion: 0.14
Nodes (46): confeti(), lluviaTortillas(), historia(), historiaDe(), reglas(), fiesta(), porra(), porraHTML() (+38 more)

### Community 46 - "hablar.js"
Cohesion: 0.24
Nodes (14): historia2(), historia3(), historia4(), hablarPausado(), armarEscucha(), material(), MODOS, TXT (+6 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.08
Nodes (58): ajustarZonasTactiles(), ANCHO, anclarZoom(), anilloAPath(), bonito(), clamp(), COLOR_DEFECTO, colorDe() (+50 more)

### Community 49 - "loteria/[[ruta]].js"
Cohesion: 0.20
Nodes (18): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarApodo() (+10 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 55 - "estado"
Cohesion: 0.11
Nodes (42): red(), botonWhatsApp(), terminarEntrada(), main, pantalla(), consejos(), cotorreos(), recetas() (+34 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.12
Nodes (28): Etapa 4 descartada y melodías de las rondas afinadas (dic 2026), hz(), MAESTRO, notasDelAcorde(), choques(), clase(), clasesDelAcorde(), compasesDe() (+20 more)

### Community 58 - "vistas/fiesta.js"
Cohesion: 0.19
Nodes (23): El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario(), ESCENARIOS, FOCOS, fondo(), fondoFeria() (+15 more)

### Community 59 - "vistas/juntos.js"
Cohesion: 0.05
Nodes (63): enlaceWhatsApp(), urlApp(), CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica (+55 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "voz.js"
Cohesion: 0.15
Nodes (22): La película de Granma: arreglos de la revisión independiente (dic 2026), La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decir(), decirPreferido() (+14 more)

### Community 63 - "vistas/loteria.js"
Cohesion: 0.18
Nodes (23): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+15 more)

### Community 64 - "ui.js"
Cohesion: 0.07
Nodes (62): puntoCardinal(), ahoraMs(), alternarInteres(), alternarZona(), ANCHO_LATERAL, armarTarjetas(), bonito(), cero() (+54 more)

### Community 65 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 66 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 67 - "mundo.js"
Cohesion: 0.06
Nodes (41): emblemaDe(), ambienteDe(), ANCHO, azar(), celdaDe(), CLAVES, componentes(), crearMundo() (+33 more)

### Community 68 - "ref_node_http"
Cohesion: 0.10
Nodes (13): ./assets/animaciones/index.js, { chromium }, errores, fallas, R, srv, T, estado (+5 more)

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
Cohesion: 0.18
Nodes (17): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+9 more)

### Community 73 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.20
Nodes (9): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1) (+1 more)

### Community 74 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.14
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 76 - "nat"
Cohesion: 0.24
Nodes (18): FLAGS, PROXY_URL, VERSIONES, versionesDe(), versionPorId(), getPassage(), listBooks(), proveedorDe() (+10 more)

### Community 77 - "montarEscena"
Cohesion: 0.09
Nodes (38): ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose(), montarEscena() (+30 more)

### Community 78 - "emblemas.js"
Cohesion: 0.13
Nodes (30): arbol(), arco(), ave(), bola(), cajaDe(), casa(), disco(), dosAguas() (+22 more)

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
Nodes (9): codigoDe(), FIESTA, FRASES_APP, frasesGranma(), L(), pad(), RAIZ, RUTA_FRASES (+1 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (24): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), RADIO_AVISO, RADIO_PARADA, textos() (+16 more)

### Community 85 - "mezclar"
Cohesion: 0.27
Nodes (11): comillas(), ejerciciosDeCapitulo(), otros(), armarPrueba(), distintos(), NOTA_MINIMA, repartir(), tamanoPrueba() (+3 more)

### Community 86 - "crearCamara"
Cohesion: 0.16
Nodes (30): ahora(), crearCamara(), acercarMapa(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar() (+22 more)

### Community 87 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 88 - "camino-mundo.test.mjs"
Cohesion: 0.09
Nodes (28): EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, accesorio(), ACCESORIOS, ALTURA, colorPiel() (+20 more)

### Community 89 - "ref_node_assert"
Cohesion: 0.27
Nodes (6): leer(), RAIZ, recetas, huella(), leer(), { paquetes }

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.15
Nodes (30): actualizar(), alcanza(), arco(), avance(), bandolon(), CUERPOS, desbloqueadas(), flor() (+22 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.18
Nodes (14): ALCANCES, ALCOHOL, bil(), ESCENAS_MIRADOR, faltaTexto(), FEO, frases(), MARCAS (+6 more)

### Community 93 - "preguntas.js"
Cohesion: 0.23
Nodes (23): mezclarCon(), normalizarTexto(), algunoParecido(), armarComer(), armarOpciones(), armarPalabras(), armarVisitar(), bil() (+15 more)

### Community 94 - "u"
Cohesion: 0.13
Nodes (36): bilHTML(), CHIP(), estrellasHTML(), fechaCorta(), abrirAyuda(), abrirDestinos(), accesoriosNuevosHTML(), cabeceraPostal() (+28 more)

### Community 95 - "ref_node_path"
Cohesion: 0.07
Nodes (22): huellas(), RAIZ, VERSIONES_PD, B, formas, G, RAIZ, EN (+14 more)

### Community 96 - "svgCocina"
Cohesion: 0.29
Nodes (9): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+1 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.11
Nodes (21): armar(), encuadreMapa(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar(), extremosNdcY(), factorAspecto(), FOV_BASE (+13 more)

### Community 98 - "contenido.test.mjs"
Cohesion: 0.07
Nodes (59): hilo(), logoVapor(), aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), versionInstalada() (+51 more)

### Community 99 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 100 - "crearJuego"
Cohesion: 0.15
Nodes (24): 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+16 more)

### Community 101 - "destinos.js"
Cohesion: 0.18
Nodes (22): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), distanciaKm(), esParada(), ESTADOS_POR_ZONA (+14 more)

### Community 102 - "camino-mallas.test.mjs"
Cohesion: 0.15
Nodes (16): color, conteos(), esMalla(), transformar(), marcaDeMar(), anillosReales, areaArriba(), cerca() (+8 more)

### Community 103 - "camino-mates.test.mjs"
Cohesion: 0.17
Nodes (9): puntoEnAnillo(), lerp(), suave(), v3, anillosReales, cerca(), mapa, revisarTriangulacion() (+1 more)

### Community 104 - "vistas/rondas.js"
Cohesion: 0.19
Nodes (19): Etapa 3: rondas (`#/rondas`), Probar en local, rondas(), unidadesPorCompas(), boton(), pivote(), puntada(), rizo() (+11 more)

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.26
Nodes (18): ACCIONES, anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal(), lugar(), lugarDe() (+10 more)

### Community 106 - "camino-preguntas.test.mjs"
Cohesion: 0.11
Nodes (18): crearAzar(), semillaNum(), armarMision(), MISIONES, PREGUNTAS_POR_MISION, CDM, GDL, LAP (+10 more)

### Community 107 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.15
Nodes (12): «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), 9. Mejoras del mapa (pedido del dueño, dic 2026) (+4 more)

### Community 108 - "mezcla.js"
Cohesion: 0.23
Nodes (17): El camino por México (dic 2026), esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num() (+9 more)

### Community 109 - "4. Contratos de los módulos"
Cohesion: 0.13
Nodes (16): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1), 4.4 `render.js` (A2) — renderer WebGL propio (+8 more)

### Community 110 - "monumentos.js"
Cohesion: 0.42
Nodes (11): angel(), arbolito(), BRILLO_AGUA, CONSTRUCTORES, cristoNoas(), hueso(), lamina(), minerva() (+3 more)

### Community 111 - "audios.mjs"
Cohesion: 0.16
Nodes (5): RAIZ, SALIDA, consejos, lista, historia

### Community 112 - "loteria.test.mjs"
Cohesion: 0.16
Nodes (14): ORIGEN, VIDA_MS, armarPartida(), azar(), barajar(), casillasDe(), cumple(), GRACIA (+6 more)

### Community 113 - "ref_node_module"
Cohesion: 0.13
Nodes (11): {chromium}, DOCS, esc(), fmt(), md, boton, { chromium }, errs (+3 more)

### Community 114 - "camino-contenido.test.mjs"
Cohesion: 0.20
Nodes (8): cargarContexto(), camino, destinos, mapa, R, recetas, ruta, cargarReales()

### Community 115 - "mirador-vista.js"
Cohesion: 0.46
Nodes (7): proyectarConMatriz(), abrirVisor(), direccionSol(), gradosPorPixel(), inclinacionGiroscopio(), inclinacionInicial(), rumboGiroscopio()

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

### Community 120 - "habla.js"
Cohesion: 0.23
Nodes (13): cola, dividir(), escribir(), esperarTurno(), faltaParaHablar(), GESTO, hablar(), nodosDeTexto() (+5 more)

### Community 122 - "audios-granma.mjs"
Cohesion: 0.24
Nodes (8): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA

### Community 123 - "montar"
Cohesion: 0.40
Nodes (14): vozActiva(), accionDe(), montar(), ajusta(), arranca(), avanza(), capa(), ir() (+6 more)

### Community 124 - "cotorreo.mjs"
Cohesion: 0.33
Nodes (6): cotorreos, lista, P(), QQ, QR, T()

### Community 125 - "j"
Cohesion: 0.47
Nodes (6): capas(), fuente(), glos(), j(), paquetes, peso()

### Community 126 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 127 - "datos.js"
Cohesion: 0.14
Nodes (24): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), 4.14 `vistas/camino.js` (A4b), camino(), cargarJSON(), CARGAS, historiaN(), historias(), juegosCalle() (+16 more)

### Community 128 - "tgt"
Cohesion: 0.19
Nodes (20): coloquial(), platicas(), hablar(), anotar(), buscar(), cargar(), cargarBiblico(), cerrarGlosa() (+12 more)

### Community 129 - "visibilidad.js"
Cohesion: 0.53
Nodes (5): alCambiar(), aplicar(), forzarOculta(), pausadas, pausarSiOculta()

### Community 130 - "lento.js"
Cohesion: 0.53
Nodes (5): esBocina(), iniciarLento(), PEREZOSO, ponerLentos(), pedirLenta()

### Community 131 - "qa-loteria-cache.mjs"
Cohesion: 0.22
Nodes (7): { chromium }, errores, estado, fallas, R, srv, T

### Community 132 - "animaciones/mipersonaje.js"
Cohesion: 0.70
Nodes (4): darVida(), GESTOS, programarParpadeo(), sinMovimiento()

## Knowledge Gaps
- **10 isolated node(s):** `./js/oido-propio.js`, `./vistas/pelicula.js`, `avisos`, `bus`, `EN_FEMENINO` (+5 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1156 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `tgt`, `lento.js`, `js/descargas.js`, `ponerEscena`, `montarUI`, `ejercicios.js`, `montar`, `cuenta.js`, `pj`, `hablar.js`, `montarPlano`, `estado`, `vistas/fiesta.js`, `vistas/juntos.js`, `vistas/loteria.js`, `ui.js`, `app.js`, `nat`, `montarEscena`, `mezclar`, `vistas/fiesta.js`, `contenido.test.mjs`, `vistas/rondas.js`, `vistas/pelicula.js`, `SPEC · El camino por México (mapa 3D jugable)`, `habla.js`, `montar`, `datos.js`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `montarUI()` (e.g. with `abrirViaje()` and `actualizar()`) actually correct?**
  _`montarUI()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/oido-propio.js`, `./vistas/pelicula.js`, `avisos` to the rest of the system?**
  _10 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `cuenta/[[ruta]].js` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `svgCocina`, `ejercicios.js`, `Granma Sazón`, `Cuentos de Granma (27 nov)`, `gen-personajes.mjs`, `Recetas por región, con su historia (fase 1, 27 nov)`, `SPEC · El camino por México (mapa 3D jugable)`, `Recordatorio diario con servidor propio (26 nov)`, `Voz de los abuelos`, `Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)`, `rondas.test.mjs`, `vistas/fiesta.js`, `voz.js`, `datos.js`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `mirador.js` be split into smaller, more focused modules?**
  _Cohesion score 0.10588235294117647 - nodes in this community are weakly interconnected._
- **Why does `pj()` connect `estado` to `ui.js`, `tgt`, `js/descargas.js`, `ejercicios.js`, `contenido.test.mjs`, `montarUI`, `montar`, `app.js`, `vistas/pelicula.js`, `vistas/rondas.js`, `montar`, `nat`, `pj`, `hablar.js`, `vistas/juntos.js`, `vistas/loteria.js`, `u`, `datos.js`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._