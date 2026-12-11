# Graph Report - granma-sazon  (2026-12-11)

## Corpus Check
- 333 files · ~917,815 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .css 5, (none) 3, .webmanifest 1)

## Summary
- 4203 nodes · 11251 edges · 161 communities (148 shown, 13 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 439 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c1e3e980`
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
- mar.js
- api/biblia.js
- Ejemplos: 2 buenos y 2 malos por tipo
- Contenido de Granma Sazón
- Biblia: arquitectura, versiones y derechos
- contenido.test.mjs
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
- pista.js
- camino.js
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- manejo/escena.js
- loteria/[[ruta]].js
- crearSalaEnLinea
- qa-manejo-en-linea.mjs
- qa-loteria-familia.mjs
- mundo.js
- camino/ui.js
- camino-destinos-datos.test.mjs
- crearJuego
- Granma Sazón
- js/descargas.js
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
- receta.js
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
- $$
- qa-camino-pueblos.mjs
- camino-camara.test.mjs
- verificar-originales.mjs
- Sala
- manejo.js
- destinos.js
- manejo-mar.test.mjs
- manejo-salas.test.mjs
- qa-cocina-paginas.mjs
- vistas/pelicula.js
- montar
- 4. Contratos de los módulos
- mezcla.js
- ../js/state.js?pestanaB
- unir
- camino-ui.test.mjs
- habla.js
- manejo-carrera.test.mjs
- ref_node_fs
- qa-manejo-mar.mjs
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- SPEC · El camino por México (mapa 3D jugable)
- camino-preguntas.test.mjs
- Jugar juntos: patrimonio de juegos y convivencia
- ciudad.js
- manejo-inclinar.test.mjs
- manejo/escena.js
- qa-fiesta.mjs
- transformar
- arboles.js
- fisica.js
- audio.js
- manejo/reglas.js
- pj
- manejo-pista.test.mjs
- SPEC — Manejar por México (parte A: manejo, cámara y ciudad de prueba)
- controles.js
- SPEC — Manejar, parte E: el mar, personas, juego en vivo abierto y pantalla horizontal
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- crearMar
- svgCocina
- montar
- datos.js
- mirador-vista.js
- Cons
- vistas/rondas.js
- qa-manejo-carretera.mjs
- camino-ritmo.test.mjs
- Cons
- distancias.js
- ref_node_fs
- crearGeoCircuito
- qa-primera-vez.mjs
- qa-regiones.mjs
- SPEC — Manejar con amigos (parte D: en línea)
- sala.js
- montarCapaAmigos
- qa-manejo-carreras.mjs
- s
- salaEntrar
- Salas de «Manejar con amigos»: cómo están armadas

## God Nodes (most connected - your core abstractions)
1. `u()` - 236 edges
2. `esc()` - 155 edges
3. `../js/state.js?pestanaB` - 108 edges
4. `unir()` - 103 edges
5. `montarUI()` - 93 edges
6. `estado()` - 93 edges
7. `guardar()` - 93 edges
8. `pj()` - 89 edges
9. `nat()` - 85 edges
10. `$$` - 84 edges

## Surprising Connections (you probably didn't know these)
- `El Camino de las Escrituras: la Biblia entera sobre su mapa (dic 2026)` --references--> `crearCamara()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/camino/camara.js
- `4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo` --references--> `armarMision()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/preguntas.js
- `Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)` --references--> `recetas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `4. Personas caminando (`js/manejo/peatones.js`)` --references--> `plaza()`  [INFERRED]
  docs/specs/SPEC-manejo-mar-en-vivo.md → js/manejo/ciudad.js
- `4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego)` --references--> `svgPersonaje()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/mipersonaje.js

## Import Cycles
- None detected.

## Communities (161 total, 13 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "unir"
Cohesion: 0.10
Nodes (43): emblemaDe(), abanico(), arbusto(), armarMirador(), azar(), barandal(), BARRANCA, barrancaPared() (+35 more)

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
Nodes (69): FLAGS, VERSIONES, versionesDe(), versionPorId(), getPassage(), listBooks(), proveedorDe(), proveedores (+61 more)

### Community 7 - "provider.js"
Cohesion: 0.18
Nodes (7): BibleProvider, PROXY_URL, libros(), LocalPublicDomain, parsearReferencia(), RemoteLicensed, sinAcentos()

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.13
Nodes (23): Granma cocinando: una escena para cada paso de cada receta (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), accionDePaso(), brazoD(), brazoI(), cuenco(), ESCENAS, f() (+15 more)

### Community 9 - "publicar.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, jobs, publicar, name, on, push (+12 more)

### Community 10 - "app.js"
Cohesion: 0.11
Nodes (31): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+23 more)

### Community 12 - "mapa-escrituras.mjs"
Cohesion: 0.08
Nodes (18): aMar, arcos, aristas, aTierra, CAJA, campo, COLS, FILAS (+10 more)

### Community 13 - "qa-animaciones.mjs"
Cohesion: 0.11
Nodes (14): ejs, errores, fallas, hist, malas, nom, pal, PERMITIDAS (+6 more)

### Community 14 - "scripts"
Cohesion: 0.08
Nodes (25): description, engines, node, name, private, scripts, biblia, build (+17 more)

### Community 15 - "qa-juntos.mjs"
Cohesion: 0.11
Nodes (10): ./js/cuenta.js, abrir(), { chromium }, D, errores, estado(), fallas, R (+2 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Cambios frente al SPEC original"
Cohesion: 0.03
Nodes (63): 16 playas nuevas en la vista 360 (dic 2026), Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Banco de rendimiento de la vista 360 y del mapa (dic 2026), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov) (+55 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "montarUI"
Cohesion: 0.11
Nodes (51): infoDe(), montarUI(), abrirDestinos(), abrirHoja(), abrirMirador(), abrirPostal(), abrirViaje(), aceptarViaje() (+43 more)

### Community 21 - "mallas.js"
Cohesion: 0.10
Nodes (43): 2.4 Mallas (formato de `mallas.js`, cada una ≤ 150 000 vértices, `Uint32` solo si pasa de 65 535, todas pasan `validar`), 2.3 Lo que devuelve, Acum, aRGB(), armar(), cinta(), color, conteos() (+35 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "escena.js"
Cohesion: 0.07
Nodes (46): ahora(), ANCHOS, BANCA, colocarLugares(), COLOR_ORO, COLOR_TENUE, CORTES, difAng() (+38 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.08
Nodes (24): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+16 more)

### Community 28 - "juntos.test.mjs"
Cohesion: 0.05
Nodes (62): enlaceWhatsApp(), urlApp(), CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica (+54 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "mar.js"
Cohesion: 0.08
Nodes (24): puntoEnAnillo(), m4, suave(), v3, ANCHO_PUERTA, armarPuertas(), C, construirDetalles() (+16 more)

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

### Community 35 - "contenido.test.mjs"
Cohesion: 0.09
Nodes (57): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), C, cargarImg(), generarConstancia(), BORRADO_MS, jugar() (+49 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.20
Nodes (9): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: si es de internet o de IA, se avisa que puede tener errores, Regla permanente: todo va en granmasazon.app (+1 more)

### Community 38 - "ref_node_module"
Cohesion: 0.04
Nodes (38): errores, estado, fallas, ok(), R, srv, TIPOS, version() (+30 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "estado"
Cohesion: 0.23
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

### Community 45 - "carretera.js"
Cohesion: 0.05
Nodes (80): 1. Piezas y quién las escribe, 2.1 Trazo, 2.2 Sección, 2.4 Pruebas (`test/manejo-carretera.test.mjs`), 2. `js/manejo/carretera.js` (ayudante 1), 3.1 `fisica.js`: piso fuera del asfalto, 3.2 `js/manejo/reglas-carretera.js`, 3.3 `js/manejo/trafico.js` (+72 more)

### Community 46 - "permisos.js"
Cohesion: 0.07
Nodes (58): hilo(), logoVapor(), aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), versionInstalada() (+50 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.11
Nodes (40): ajustarZonasTactiles(), anclarZoom(), clamp(), escalaAjustada(), escalaSeguir(), fin(), limitarCentro(), montarPlano() (+32 more)

### Community 49 - "manejo.js"
Cohesion: 0.17
Nodes (18): BAJA, costaDe(), hayCarretera(), lugaresManejo(), MAR_POR_ESTADO, MAR_POR_LUGAR, MAR_POR_ZONA, ok() (+10 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "escrituras.test.mjs"
Cohesion: 0.06
Nodes (66): lerp(), aGeo(), aMundo(), ANCHO, CAJA, FALLA, FONDO, KM_POR_UNIDAD (+58 more)

### Community 55 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.11
Nodes (33): Etapa 4 descartada y melodías de las rondas afinadas (dic 2026), Jarabe Tapatío y motor por secciones, armar(), hz(), leer(), notasDelAcorde(), pico(), seccionesDe() (+25 more)

### Community 58 - "pista.js"
Cohesion: 0.11
Nodes (35): aabbDe(), bandera(), C, cajaO(), cifras(), crearMarco(), crearPista(), edificio() (+27 more)

### Community 59 - "camino.js"
Cohesion: 0.39
Nodes (9): entradaAMundo(), camino(), horaDelDia(), montar(), ajustarMargenes(), alCuadro(), alPueblo(), ponerEscena() (+1 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.11
Nodes (9): abrir(), { chromium }, d, errores, estado(), fallas, R, srv (+1 more)

### Community 62 - "manejo/escena.js"
Cohesion: 0.14
Nodes (17): c01(), clamp(), Cons, crearCarril(), crearPeatones(), colocar(), paso(), reiniciar() (+9 more)

### Community 63 - "loteria/[[ruta]].js"
Cohesion: 0.10
Nodes (33): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarViejas() (+25 more)

### Community 64 - "crearSalaEnLinea"
Cohesion: 0.08
Nodes (37): colorDe(), COLORES, crearSalaEnLinea(), alCaer(), altaJugador(), cerrarDefinitivo(), cerrarSocket(), conectar() (+29 more)

### Community 65 - "qa-manejo-en-linea.mjs"
Cohesion: 0.09
Nodes (15): ORIGEN, CAPT, { chromium }, env, estadoApp, fallas, GL, navegadores (+7 more)

### Community 66 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 67 - "mundo.js"
Cohesion: 0.04
Nodes (57): 10. «Mirar alrededor»: vista 360 dibujada y km en línea recta (pedido del dueño, dic 2026), EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, ACCESORIOS, ALTURA, ambienteDe() (+49 more)

### Community 68 - "camino/ui.js"
Cohesion: 0.07
Nodes (59): puntoCardinal(), ahoraMs(), alternarInteres(), alternarZona(), ANCHO_LATERAL, armarTarjetas(), bonito(), cero() (+51 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.09
Nodes (34): ALCOHOL, ALCOHOL_EXACTO, ARCHIVO_DESTINOS, CAMPOS, cargarContexto(), coma(), DIST_MIN_MAPA, dosDecimales() (+26 more)

### Community 70 - "crearJuego"
Cohesion: 0.14
Nodes (25): 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+17 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "js/descargas.js"
Cohesion: 0.12
Nodes (36): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), paquetes(), activos (+28 more)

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
Cohesion: 0.06
Nodes (26): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+18 more)

### Community 77 - "montarEscena"
Cohesion: 0.09
Nodes (40): proyectarConMatriz(), ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose() (+32 more)

### Community 78 - "manejo-trafico.test.mjs"
Cohesion: 0.09
Nodes (34): clamp(), crearArbitroCarretera(), avance(), evento(), limiteDeS(), limiteEn(), proy(), resumen() (+26 more)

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

### Community 83 - "receta.js"
Cohesion: 0.08
Nodes (56): Recetas por región, con su historia (fase 1, 27 nov), Revisión de riesgos de las historias (27 nov), alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar() (+48 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (24): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), RADIO_AVISO, RADIO_PARADA, textos() (+16 more)

### Community 85 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 86 - "crearCamara"
Cohesion: 0.16
Nodes (30): ahora(), crearCamara(), acercarMapa(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar() (+22 more)

### Community 87 - "validar-pueblos.mjs"
Cohesion: 0.13
Nodes (19): 4.7 `mundo.js` (A3), crearProyector(), E, estadoEn(), m(), t(), CAMPOS, MAX_PUEBLOS (+11 more)

### Community 88 - "qa-offline.mjs"
Cohesion: 0.14
Nodes (11): ejs, errores, fallas, hist, pal, propias, RAIZ, rec (+3 more)

### Community 89 - "js/mipersonaje.js"
Cohesion: 0.16
Nodes (23): alcanza(), arco(), bandolon(), CUERPOS, flor(), guitarra(), guitarron(), K (+15 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.15
Nodes (28): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario() (+20 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.08
Nodes (32): Reto de la vista 360 (dic 2026), 11. Pueblos ligeros: muchos pueblos y playas en el mapa (pedido del dueño, dic 2026), RETO_INFO, ALCANCES, ALCOHOL, armarCamino(), bil(), cargarContexto() (+24 more)

### Community 93 - "preguntas.js"
Cohesion: 0.20
Nodes (28): crearAzar(), mezclarCon(), normalizarTexto(), semillaNum(), algunoParecido(), armarComer(), armarMision(), armarOpciones() (+20 more)

### Community 94 - "qa-oido-propio.mjs"
Cohesion: 0.09
Nodes (16): ./js/oido-propio.js, CAPT, { chromium }, ejs, errores, estado, fallas, hastaHablar() (+8 more)

### Community 95 - "$$"
Cohesion: 0.14
Nodes (30): red(), botonWhatsApp(), consejos(), cotorreos(), recetas(), regiones(), avisar(), Ln() (+22 more)

### Community 96 - "qa-camino-pueblos.mjs"
Cohesion: 0.15
Nodes (9): CAPT, { chromium }, fallas, GL, mundo, R, say, srv (+1 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.12
Nodes (20): armar(), encuadreMapa(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar(), extremosNdcY(), factorAspecto(), FOV_BASE (+12 more)

### Community 98 - "verificar-originales.mjs"
Cohesion: 0.14
Nodes (26): comprobar(), consHe(), esNT(), FINALES, formaEnAT(), griegoNT(), _he, hebreo() (+18 more)

### Community 99 - "Sala"
Cohesion: 0.18
Nodes (8): 2.2 Durable Object `Sala` (`servidor/salas/sala.js`), adjunto(), cerrar(), enviar(), fin(), red(), Sala, veh()

### Community 100 - "manejo.js"
Cohesion: 0.12
Nodes (28): PISTAS, ANIMALES, apodoAuto(), cerrarSala(), cerrarSiSalio(), conectar(), crearPuente(), crearSala() (+20 more)

### Community 101 - "destinos.js"
Cohesion: 0.18
Nodes (22): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), distanciaKm(), esParada(), ESTADOS_POR_ZONA (+14 more)

### Community 102 - "manejo-mar.test.mjs"
Cohesion: 0.10
Nodes (12): clamp(), crearArbitroMar(), evento(), limiteEn(), resumen(), revisar(), cruzaPuerta(), formatoTiempo() (+4 more)

### Community 103 - "manejo-salas.test.mjs"
Cohesion: 0.10
Nodes (25): atender(), codigoValido(), CUPO_PASEO, cupoDe(), INTENTOS, json(), leer(), lugarPublico() (+17 more)

### Community 104 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.26
Nodes (18): ACCIONES, anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal(), lugar(), lugarDe() (+10 more)

### Community 106 - "montar"
Cohesion: 0.12
Nodes (38): salidaDe(), esc(), fmtReto(), fmtTiempo(), kmTxt(), montar(), avisar(), cambiarCamara() (+30 more)

### Community 107 - "4. Contratos de los módulos"
Cohesion: 0.14
Nodes (15): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1), 4.5 `camara.js` (A2) (+7 more)

### Community 108 - "mezcla.js"
Cohesion: 0.13
Nodes (23): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), MISIONES, num() (+15 more)

### Community 109 - "../js/state.js?pestanaB"
Cohesion: 0.13
Nodes (27): «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), pantalla(), actualizar(), avance(), desbloqueadas(), ganada(), ../js/state.js?pestanaB, actividad() (+19 more)

### Community 110 - "unir"
Cohesion: 0.18
Nodes (48): Faro del Comercio y Cristo de las Noas con más detalle (dic 2026), 1.1 Árbitro del mar (`js/manejo/reglas-mar.js`), 1. El mar (`js/manejo/mar.js`), reconstruirEmblemas(), caja(), cilindro(), esfera(), unir() (+40 more)

### Community 111 - "camino-ui.test.mjs"
Cohesion: 0.15
Nodes (18): ANCHO, anilloAPath(), bonito(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO, crearMiniMapa(), crearRepartidor() (+10 more)

### Community 112 - "habla.js"
Cohesion: 0.05
Nodes (59): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR, iniciarAnimaciones() (+51 more)

### Community 113 - "manejo-carrera.test.mjs"
Cohesion: 0.05
Nodes (69): 1. Piezas y quién las escribe, 2.1 Catálogo (exactamente estos 5, en este orden), 2.2 Sección y piso, 2.3 Lo que devuelve, 2.5 Pruebas (`test/manejo-pista.test.mjs`), 2. `js/manejo/pista.js` (ayudante 1), 3.1 `js/manejo/rivales.js`, 3.2 `js/manejo/carrera.js` (+61 more)

### Community 114 - "ref_node_fs"
Cohesion: 0.11
Nodes (14): ROPAS, ./assets/animaciones/index.js, { chromium }, errores, fallas, R, srv, T (+6 more)

### Community 115 - "qa-manejo-mar.mjs"
Cohesion: 0.08
Nodes (14): CAPT, { chromium }, env, estadoApp, fallas, GL, navegadores, persona() (+6 more)

### Community 116 - "Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)"
Cohesion: 0.67
Nodes (3): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

### Community 117 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.11
Nodes (18): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 5. Juego: reglas, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), 8.1 Qué se agrega (+10 more)

### Community 118 - "camino-preguntas.test.mjs"
Cohesion: 0.09
Nodes (18): MISIONES, PREGUNTAS_POR_MISION, CDM, GDL, LAP, MAZ, palabras4(), PES (+10 more)

### Community 119 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.20
Nodes (9): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1) (+1 more)

### Community 120 - "ciudad.js"
Cohesion: 0.10
Nodes (25): arcoL(), C, c01(), cajaL(), Cons, crearCiudad(), crearRng(), cuadL() (+17 more)

### Community 121 - "manejo-inclinar.test.mjs"
Cohesion: 0.22
Nodes (14): anguloDelJuego(), crearInclinar(), alSensor(), anguloPantalla(), oir(), giroDeInclinacion(), INCLINACION_MAX, inclinacionLateral() (+6 more)

### Community 122 - "manejo/escena.js"
Cohesion: 0.09
Nodes (31): alejarDeCajas(), crearCamaraManejo(), difAng(), fin(), FOV_EXTRA, FOV_PRIMERA, FOV_TERCERA, fovPara() (+23 more)

### Community 123 - "qa-fiesta.mjs"
Cohesion: 0.16
Nodes (11): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+3 more)

### Community 124 - "transformar"
Cohesion: 0.31
Nodes (17): 1. Reglas duras (las del repo), transformar(), bola(), c01(), camioneta(), COLORES, Cons, construirRueda() (+9 more)

### Community 125 - "arboles.js"
Cohesion: 0.34
Nodes (14): aAltura(), azar(), frondoso(), hojaPalma(), matorral(), nivel(), palma(), pino() (+6 more)

### Community 126 - "fisica.js"
Cohesion: 0.12
Nodes (24): cajaOk(), chocarUnaVez(), circulos(), dentro(), kmh(), kTierra(), limpiar(), MARCHAS (+16 more)

### Community 127 - "audio.js"
Cohesion: 0.14
Nodes (21): cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), fundido(), leerVolumenes(), limitar(), ponerVolumen() (+13 more)

### Community 128 - "manejo/reglas.js"
Cohesion: 0.16
Nodes (15): CICLO, clamp(), colorSemaforo(), crearArbitro(), evento(), limiteEn(), resumen(), revisar() (+7 more)

### Community 129 - "pj"
Cohesion: 0.09
Nodes (69): lluviaTortillas(), Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), historiaDe(), historiaN(), historias(), mapaDe(), numeroDe(), comillas() (+61 more)

### Community 132 - "manejo-pista.test.mjs"
Cohesion: 0.15
Nodes (6): CIRCUITOS, derecha(), en(), IDS, POR, TABLA

### Community 133 - "SPEC — Manejar por México (parte A: manejo, cámara y ciudad de prueba)"
Cohesion: 0.18
Nodes (10): 2. Convenciones (todas las piezas), 3. Archivos y quién los escribe, 4.1 `fisica.js`, 4.2 `reglas.js`, 4.3 `ciudad.js`, 4.4 `vehiculos.js`, 4. Contratos, 5. Escena y vista (principal) (+2 more)

### Community 134 - "controles.js"
Cohesion: 0.20
Nodes (17): crearControles(), destruir(), leer(), mando(), soltar(), fin(), giroDeArrastre(), lim() (+9 more)

### Community 135 - "SPEC — Manejar, parte E: el mar, personas, juego en vivo abierto y pantalla horizontal"
Cohesion: 0.17
Nodes (11): 2. Física de agua (`js/manejo/fisica.js`), 3. Lancha y moto acuática (`js/manejo/vehiculos.js`), 4. Personas caminando (`js/manejo/peatones.js`), 5. En vivo abierto (salas públicas), 6. Pantalla horizontal, 7. Pruebas, 8.1 Manejar moviendo el celular (`js/manejo/inclinar.js`), 8.2 Frases fijas (`js/vistas/manejo-amigos.js`, `servidor/salas/sala.js`) (+3 more)

### Community 139 - "crearMar"
Cohesion: 0.33
Nodes (11): conNormales(), crearMar(), arriba(), construirMar(), construirSuelo(), distTierra(), mallaIsla(), ola() (+3 more)

### Community 140 - "svgCocina"
Cohesion: 0.21
Nodes (12): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+4 more)

### Community 141 - "montar"
Cohesion: 0.40
Nodes (14): vozActiva(), accionDe(), montar(), ajusta(), arranca(), avanza(), capa(), ir() (+6 more)

### Community 142 - "datos.js"
Cohesion: 0.11
Nodes (32): confeti(), 4.14 `vistas/camino.js` (A4b), cargarJSON(), CARGAS, coloquial(), escrituras(), historia(), historia2() (+24 more)

### Community 143 - "mirador-vista.js"
Cohesion: 0.40
Nodes (9): Giroscopio de «Mirar alrededor»: de pie, reclinado y acostado (dic 2026), abrirVisor(), diferenciaRumbo(), direccionSol(), gradosPorPixel(), inclinacionInicial(), norm360(), suave() (+1 more)

### Community 145 - "vistas/rondas.js"
Cohesion: 0.19
Nodes (18): Etapa 3: rondas (`#/rondas`), Probar en local, rondas(), boton(), pivote(), puntada(), rizo(), svgRemendin() (+10 more)

### Community 146 - "qa-manejo-carretera.mjs"
Cohesion: 0.20
Nodes (8): CAPT, { chromium }, estadoApp, fallas, GL, R, srv, TIPOS

### Community 147 - "camino-ritmo.test.mjs"
Cohesion: 0.29
Nodes (4): hayMundoEnMemoria(), azar(), contar(), R

### Community 149 - "distancias.js"
Cohesion: 0.70
Nodes (4): cercanos(), coordOk(), ROSA, rumboEntre()

### Community 150 - "ref_node_fs"
Cohesion: 0.04
Nodes (41): huellas(), RAIZ, VERSIONES_PD, B, formas, G, RAIZ, {chromium} (+33 more)

### Community 151 - "crearGeoCircuito"
Cohesion: 0.40
Nodes (5): crearGeoCircuito(), crearGeoRecta(), evalSegs(), mod(), num()

### Community 152 - "qa-primera-vez.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 153 - "qa-regiones.mjs"
Cohesion: 0.17
Nodes (10): CAPT, { chromium }, errores, estado, fallas, grupos, R, reg (+2 more)

### Community 154 - "SPEC — Manejar con amigos (parte D: en línea)"
Cohesion: 0.22
Nodes (8): 1. Qué se puede hacer, 2.1 Función de Pages `functions/api/manejo/[[ruta]].js`, 2. Arquitectura, 3. Lugares y cupo, 5. Cliente `js/manejo/en-linea.js`, 6. La vista (`#/manejar/sala/{CODIGO}`), 7. Pruebas, SPEC — Manejar con amigos (parte D: en línea)

### Community 155 - "sala.js"
Cohesion: 0.18
Nodes (9): 4. Protocolo (WebSocket, JSON), limpiarApodo(), CARRERA_MAX_MS, CUENTA_MS, ESPERA_HOLA_MS, ESPERA_VACIA_MS, GESTOS, VEHICULOS (+1 more)

### Community 156 - "montarCapaAmigos"
Cohesion: 0.35
Nodes (11): claxon(), esc(), montarCapaAmigos(), alClic(), apodoDe(), burbuja(), carreraEnCurso(), colorDe() (+3 more)

### Community 157 - "qa-manejo-carreras.mjs"
Cohesion: 0.20
Nodes (8): CAPT, { chromium }, estadoApp, fallas, GL, R, srv, TIPOS

### Community 163 - "salaEntrar"
Cohesion: 0.90
Nodes (5): textoError(), avisoSala(), leerApodo(), salaCrear(), salaEntrar()

### Community 164 - "Salas de «Manejar con amigos»: cómo están armadas"
Cohesion: 0.33
Nodes (5): Límites del plan gratis, Privacidad, Salas abiertas (en vivo, parte E), Salas de «Manejar» en línea: cómo están armadas, Volver a publicar el Worker

## Knowledge Gaps
- **5 isolated node(s):** `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1613 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `pj`, `app.js`, `montar`, `datos.js`, `vistas/rondas.js`, `montarUI`, `escena.js`, `juntos.test.mjs`, `montarCapaAmigos`, `contenido.test.mjs`, `salaEntrar`, `estado`, `permisos.js`, `montarPlano`, `escrituras.test.mjs`, `camino.js`, `camino/ui.js`, `js/descargas.js`, `montarEscena`, `receta.js`, `vistas/fiesta.js`, `$$`, `manejo.js`, `vistas/pelicula.js`, `montar`, `../js/state.js?pestanaB`, `camino-ui.test.mjs`, `habla.js`?**
  _High betweenness centrality (0.085) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `unir()` (e.g. with `1. Reglas duras (las del repo)` and `1. El mar (`js/manejo/mar.js`)`) actually correct?**
  _`unir()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `../js/state.js?pestanaB` connect `../js/state.js?pestanaB` to `pj`, `u`, `app.js`, `datos.js`, `vistas/rondas.js`, `escena.js`, `juntos.test.mjs`, `contenido.test.mjs`, `estado`, `permisos.js`, `camino/ui.js`, `js/descargas.js`, `audio.test.mjs`, `montarEscena`, `receta.js`, `vistas/fiesta.js`, `validar-camino.mjs`, `$$`, `manejo.js`, `vistas/pelicula.js`, `mezcla.js`, `camino-ui.test.mjs`, `habla.js`, `audio.js`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._
- **Should `unir` be split into smaller, more focused modules?**
  _Cohesion score 0.10241545893719807 - nodes in this community are weakly interconnected._
- **Why does `$$` connect `$$` to `pj`, `u`, `provider.js`, `app.js`, `montar`, `datos.js`, `vistas/rondas.js`, `montarUI`, `juntos.test.mjs`, `contenido.test.mjs`, `salaEntrar`, `estado`, `permisos.js`, `escrituras.test.mjs`, `camino/ui.js`, `js/descargas.js`, `receta.js`, `vistas/fiesta.js`, `manejo.js`, `vistas/pelicula.js`, `montar`, `../js/state.js?pestanaB`, `camino-ui.test.mjs`, `habla.js`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._