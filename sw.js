/* Granma Sazón — Service Worker
 * - Núcleo de la app (HTML/CSS/JS/íconos/personajes): precache al instalar, en `granma-core-<versión>`.
 * - Paquetes descargables (historia, recetas, cotorreo, consejos, biblia): los guarda la página en
 *   `granma-pkg-<id>-f<FMT>` cuando el usuario los descarga; aquí solo se sirven.
 * - Estrategia: cache-first para contenido; stale-while-revalidate para actualizaciones en segundo plano.
 * - Los cachés viejos se limpian en `activate`.
 */
/*NUCLEO:INICIO*/
const VERSION = '9982fe65db';
const NUCLEO = [
 "assets/animaciones/animaciones.css",
 "assets/animaciones/confeti.js",
 "assets/animaciones/fiesta.js",
 "assets/animaciones/index.js",
 "assets/animaciones/mipersonaje.js",
 "assets/animaciones/personajes.js",
 "assets/animaciones/tortilla.js",
 "assets/animaciones/vapor.js",
 "assets/animaciones/visibilidad.js",
 "assets/iconos/apple-touch-icon.png",
 "assets/iconos/icon-192.png",
 "assets/iconos/icon-512.png",
 "assets/iconos/icon-maskable-192.png",
 "assets/iconos/icon-maskable-512.png",
 "assets/logo/icono-maskable.svg",
 "assets/logo/icono.svg",
 "assets/logo/logo.svg",
 "assets/personajes/abuelo-aconsejando.svg",
 "assets/personajes/abuelo-asintiendo.svg",
 "assets/personajes/abuelo-hablando.svg",
 "assets/personajes/abuelo-serio.svg",
 "assets/personajes/abuelo-sonrisa.svg",
 "assets/personajes/granma-aplaudiendo.svg",
 "assets/personajes/granma-carinosa.svg",
 "assets/personajes/granma-contenta.svg",
 "assets/personajes/granma-hablando.svg",
 "assets/personajes/granma-pensando.svg",
 "assets/platillos/agua-jamaica.webp",
 "assets/platillos/agua-limon-chia.webp",
 "assets/platillos/agua-tamarindo.webp",
 "assets/platillos/aguachile-camaron-cocido.webp",
 "assets/platillos/aguachile.webp",
 "assets/platillos/arroz-con-leche.webp",
 "assets/platillos/asado-de-boda.webp",
 "assets/platillos/ate-de-membrillo.webp",
 "assets/platillos/barbacoa-borrego-hidalgo.webp",
 "assets/platillos/barbacoa-chivo.webp",
 "assets/platillos/barbacoa-res.webp",
 "assets/platillos/birria.webp",
 "assets/platillos/bunuelos.webp",
 "assets/platillos/cabrito-al-horno.webp",
 "assets/platillos/caldillo-duranguense.webp",
 "assets/platillos/capirotada.webp",
 "assets/platillos/carne-en-su-jugo.webp",
 "assets/platillos/cemitas.webp",
 "assets/platillos/chalupas-poblanas.webp",
 "assets/platillos/champurrado.webp",
 "assets/platillos/chilaquiles-rojos.webp",
 "assets/platillos/chiles-en-nogada.webp",
 "assets/platillos/chiles-rellenos.webp",
 "assets/platillos/chilorio.webp",
 "assets/platillos/chocolate.webp",
 "assets/platillos/churros-chocolate.webp",
 "assets/platillos/cocada.webp",
 "assets/platillos/discada.webp",
 "assets/platillos/enchiladas.webp",
 "assets/platillos/esquites.webp",
 "assets/platillos/flan.webp",
 "assets/platillos/frijoles-charros.webp",
 "assets/platillos/glorias-de-linares.webp",
 "assets/platillos/gorditas-de-horno.webp",
 "assets/platillos/gorditas-laguneras.webp",
 "assets/platillos/horchata-fresa.webp",
 "assets/platillos/horchata.webp",
 "assets/platillos/jericalla.webp",
 "assets/platillos/machacado-con-huevo.webp",
 "assets/platillos/memelas.webp",
 "assets/platillos/mole-negro.webp",
 "assets/platillos/mole.webp",
 "assets/platillos/patoles.webp",
 "assets/platillos/pipian.webp",
 "assets/platillos/ponche.webp",
 "assets/platillos/pozole-blanco.webp",
 "assets/platillos/pozole-verde.webp",
 "assets/platillos/pozole.webp",
 "assets/platillos/rollos-de-membrillo.webp",
 "assets/platillos/rosca.webp",
 "assets/platillos/tacos-al-pastor.webp",
 "assets/platillos/tamales.webp",
 "assets/platillos/tejate.webp",
 "assets/platillos/tejuino.webp",
 "assets/platillos/tlayudas.webp",
 "assets/platillos/torta-ahogada.webp",
 "assets/platillos/tortitas-santa-clara.webp",
 "assets/platillos/zarandeado.webp",
 "css/app.css",
 "css/barranca.css",
 "css/camino.css",
 "css/escrituras.css",
 "css/manejo.css",
 "data/audios.json",
 "data/camino.json",
 "data/coloquial.json",
 "data/convivencia.json",
 "data/convivir.json",
 "data/escrituras.json",
 "data/escrituras/videos/1co.json",
 "data/escrituras/videos/1cr.json",
 "data/escrituras/videos/1jn.json",
 "data/escrituras/videos/1pe.json",
 "data/escrituras/videos/1re.json",
 "data/escrituras/videos/1sa.json",
 "data/escrituras/videos/1te.json",
 "data/escrituras/videos/1ti.json",
 "data/escrituras/videos/2co.json",
 "data/escrituras/videos/2cr.json",
 "data/escrituras/videos/2jn.json",
 "data/escrituras/videos/2pe.json",
 "data/escrituras/videos/2re.json",
 "data/escrituras/videos/2sa.json",
 "data/escrituras/videos/2te.json",
 "data/escrituras/videos/2ti.json",
 "data/escrituras/videos/3jn.json",
 "data/escrituras/videos/abd.json",
 "data/escrituras/videos/amo.json",
 "data/escrituras/videos/apo.json",
 "data/escrituras/videos/can.json",
 "data/escrituras/videos/col.json",
 "data/escrituras/videos/dan.json",
 "data/escrituras/videos/deu.json",
 "data/escrituras/videos/ecl.json",
 "data/escrituras/videos/efe.json",
 "data/escrituras/videos/esd.json",
 "data/escrituras/videos/est.json",
 "data/escrituras/videos/exo.json",
 "data/escrituras/videos/eze.json",
 "data/escrituras/videos/fil.json",
 "data/escrituras/videos/flm.json",
 "data/escrituras/videos/gal.json",
 "data/escrituras/videos/gen.json",
 "data/escrituras/videos/hab.json",
 "data/escrituras/videos/hag.json",
 "data/escrituras/videos/hch.json",
 "data/escrituras/videos/heb.json",
 "data/escrituras/videos/isa.json",
 "data/escrituras/videos/jer.json",
 "data/escrituras/videos/job.json",
 "data/escrituras/videos/joe.json",
 "data/escrituras/videos/jon.json",
 "data/escrituras/videos/jos.json",
 "data/escrituras/videos/jua.json",
 "data/escrituras/videos/jud.json",
 "data/escrituras/videos/jue.json",
 "data/escrituras/videos/lam.json",
 "data/escrituras/videos/lev.json",
 "data/escrituras/videos/luc.json",
 "data/escrituras/videos/mal.json",
 "data/escrituras/videos/mar.json",
 "data/escrituras/videos/mat.json",
 "data/escrituras/videos/miq.json",
 "data/escrituras/videos/nah.json",
 "data/escrituras/videos/neh.json",
 "data/escrituras/videos/num.json",
 "data/escrituras/videos/ose.json",
 "data/escrituras/videos/pro.json",
 "data/escrituras/videos/rom.json",
 "data/escrituras/videos/rut.json",
 "data/escrituras/videos/sal.json",
 "data/escrituras/videos/san.json",
 "data/escrituras/videos/sof.json",
 "data/escrituras/videos/tit.json",
 "data/escrituras/videos/zac.json",
 "data/glosario.json",
 "data/juegos-calle.json",
 "data/loteria.json",
 "data/maestra-encuesta.json",
 "data/maestra-frases.json",
 "data/maestra-misiones.json",
 "data/maestra-tobe.json",
 "data/mapa-escrituras.json",
 "data/mapa-mexico.json",
 "data/paquetes.json",
 "data/platicas.json",
 "data/regiones.json",
 "data/reglas.json",
 "data/rondas.json",
 "demo-animaciones.html",
 "index.html",
 "js/actualizar.js",
 "js/app.js",
 "js/audio.js",
 "js/barranca/escena.js",
 "js/barranca/gltf.js",
 "js/barranca/material.js",
 "js/barranca/mundo.js",
 "js/barranca/personaje.js",
 "js/barranca/recursos.js",
 "js/barranca/relieve-datos.js",
 "js/barranca/render.js",
 "js/barranca/ruta.js",
 "js/barranca/vegetal.js",
 "js/biblia/base.js",
 "js/biblia/config.js",
 "js/biblia/local.js",
 "js/biblia/provider.js",
 "js/biblia/remote.js",
 "js/camino/arboles.js",
 "js/camino/camara.js",
 "js/camino/destinos.js",
 "js/camino/distancias.js",
 "js/camino/emblemas.js",
 "js/camino/escena3d.js",
 "js/camino/geo.js",
 "js/camino/juego.js",
 "js/camino/mallas.js",
 "js/camino/mates.js",
 "js/camino/mezcla.js",
 "js/camino/mirador-vista.js",
 "js/camino/mirador.js",
 "js/camino/monito.js",
 "js/camino/monumentos.js",
 "js/camino/mundo.js",
 "js/camino/particulas.js",
 "js/camino/peso.js",
 "js/camino/plano.js",
 "js/camino/preguntas.js",
 "js/camino/render.js",
 "js/camino/ritmo.js",
 "js/camino/triangular.js",
 "js/camino/ui.js",
 "js/camino/vehiculo-camino.js",
 "js/camino/viajera.js",
 "js/cocina-pagina.js",
 "js/cocina.js",
 "js/coloquial.js",
 "js/compartir.js",
 "js/constancia.js",
 "js/creditos.js",
 "js/cronometros.js",
 "js/cuenta-vuelta.js",
 "js/cuenta.js",
 "js/datos.js",
 "js/descargas.js",
 "js/ejercicios.js",
 "js/escenarios.js",
 "js/escrituras/artes/abdias.js",
 "js/escrituras/artes/amos-jonas.js",
 "js/escrituras/artes/apocalipsis.js",
 "js/escrituras/artes/cantos.js",
 "js/escrituras/artes/cartas-juan.js",
 "js/escrituras/artes/comunes.js",
 "js/escrituras/artes/corintios.js",
 "js/escrituras/artes/cronicas.js",
 "js/escrituras/artes/ester-job.js",
 "js/escrituras/artes/exilio.js",
 "js/escrituras/artes/filemon-judas.js",
 "js/escrituras/artes/filipenses-colosenses.js",
 "js/escrituras/artes/galatas-efesios.js",
 "js/escrituras/artes/habacuc-sofonias.js",
 "js/escrituras/artes/hageo-zacarias.js",
 "js/escrituras/artes/hechos-romanos.js",
 "js/escrituras/artes/malaquias-mateo.js",
 "js/escrituras/artes/marcos-lucas.js",
 "js/escrituras/artes/miqueas-nahum.js",
 "js/escrituras/artes/oseas-joel.js",
 "js/escrituras/artes/pedro-juan.js",
 "js/escrituras/artes/profetas-mayores.js",
 "js/escrituras/artes/retorno.js",
 "js/escrituras/artes/reyes.js",
 "js/escrituras/artes/sabiduria.js",
 "js/escrituras/artes/samuel.js",
 "js/escrituras/artes/santiago-pedro.js",
 "js/escrituras/artes/tesalonicenses.js",
 "js/escrituras/artes/timoteo.js",
 "js/escrituras/artes/tito-hebreos.js",
 "js/escrituras/escena.js",
 "js/escrituras/escenas.js",
 "js/escrituras/geografia.js",
 "js/escrituras/mundo.js",
 "js/escrituras/plan.js",
 "js/escrituras/rebano.js",
 "js/escrituras/sendero.js",
 "js/escrituras/trazos.js",
 "js/escrituras/ui.js",
 "js/escrituras/video.js",
 "js/escrituras/voces.js",
 "js/escucha.js",
 "js/fx.js",
 "js/glosario.js",
 "js/granma.js",
 "js/habla.js",
 "js/juntos.js",
 "js/legal.js",
 "js/lento.js",
 "js/loteria.js",
 "js/maestra.js",
 "js/manejo/a-pie.js",
 "js/manejo/aguachile.js",
 "js/manejo/brincos.js",
 "js/manejo/buceo.js",
 "js/manejo/camara.js",
 "js/manejo/caravana.js",
 "js/manejo/carrera.js",
 "js/manejo/carretera.js",
 "js/manejo/ciudad.js",
 "js/manejo/clima.js",
 "js/manejo/cocina.js",
 "js/manejo/controles.js",
 "js/manejo/dulces.js",
 "js/manejo/en-linea.js",
 "js/manejo/escena.js",
 "js/manejo/fauna-mar.js",
 "js/manejo/fiesta-mallas.js",
 "js/manejo/fisica.js",
 "js/manejo/horizontal.js",
 "js/manejo/inclinar.js",
 "js/manejo/isla.js",
 "js/manejo/mandados.js",
 "js/manejo/maquinitas.js",
 "js/manejo/mar.js",
 "js/manejo/marchante-dibujos.js",
 "js/manejo/marchante.js",
 "js/manejo/memorama.js",
 "js/manejo/minimapa.js",
 "js/manejo/mundos.js",
 "js/manejo/objetos.js",
 "js/manejo/paradas.js",
 "js/manejo/pasaporte.js",
 "js/manejo/peatones-malecon.js",
 "js/manejo/peatones.js",
 "js/manejo/pesca.js",
 "js/manejo/pinata-dibujos.js",
 "js/manejo/pinata.js",
 "js/manejo/pista.js",
 "js/manejo/postales.js",
 "js/manejo/puente.js",
 "js/manejo/radio.js",
 "js/manejo/recetario.js",
 "js/manejo/recorridos.js",
 "js/manejo/reglas-carretera.js",
 "js/manejo/reglas-mar.js",
 "js/manejo/reglas.js",
 "js/manejo/rivales.js",
 "js/manejo/taquero.js",
 "js/manejo/trafico.js",
 "js/manejo/traviesos.js",
 "js/manejo/vehiculos.js",
 "js/manejo/viajes.js",
 "js/manejo/voz.js",
 "js/manejo/zarandeado.js",
 "js/mipersonaje.js",
 "js/musica.js",
 "js/oido-propio.js",
 "js/oido.js",
 "js/pelicula.js",
 "js/permisos.js",
 "js/personajes.js",
 "js/platillos-fotos.js",
 "js/porras.js",
 "js/pruebas.js",
 "js/recordatorios.js",
 "js/remendin.js",
 "js/rondas.js",
 "js/sound.js",
 "js/state.js",
 "js/util.js",
 "js/vistas-cuenta.js",
 "js/vistas/asi.js",
 "js/vistas/barranca.js",
 "js/vistas/biblia.js",
 "js/vistas/camino.js",
 "js/vistas/consejos.js",
 "js/vistas/convivir.js",
 "js/vistas/cotorreo.js",
 "js/vistas/descargas.js",
 "js/vistas/escrituras.js",
 "js/vistas/fiesta.js",
 "js/vistas/hablar.js",
 "js/vistas/historia.js",
 "js/vistas/inicio.js",
 "js/vistas/juegos.js",
 "js/vistas/juntos.js",
 "js/vistas/leccion.js",
 "js/vistas/legal.js",
 "js/vistas/loteria.js",
 "js/vistas/maestra-mision.js",
 "js/vistas/maestra-practica.js",
 "js/vistas/maestra-tobe.js",
 "js/vistas/maestra-ui.js",
 "js/vistas/maestra.js",
 "js/vistas/manejo-aguachile.js",
 "js/vistas/manejo-amigos.js",
 "js/vistas/manejo-aventon.js",
 "js/vistas/manejo-brincos.js",
 "js/vistas/manejo-buceo.js",
 "js/vistas/manejo-caravana.js",
 "js/vistas/manejo-cocina.js",
 "js/vistas/manejo-isla.js",
 "js/vistas/manejo-mandados.js",
 "js/vistas/manejo-maquinitas.js",
 "js/vistas/manejo-marchante.js",
 "js/vistas/manejo-memorama.js",
 "js/vistas/manejo-minimapa.js",
 "js/vistas/manejo-paradas.js",
 "js/vistas/manejo-pesca.js",
 "js/vistas/manejo-pinata.js",
 "js/vistas/manejo-radio.js",
 "js/vistas/manejo-recetario.js",
 "js/vistas/manejo-recorrido.js",
 "js/vistas/manejo-taquero.js",
 "js/vistas/manejo-traviesos.js",
 "js/vistas/manejo-voz.js",
 "js/vistas/manejo-zarandeado.js",
 "js/vistas/manejo.js",
 "js/vistas/onboarding.js",
 "js/vistas/pasaporte.js",
 "js/vistas/pelicula.js",
 "js/vistas/perfil.js",
 "js/vistas/personaje.js",
 "js/vistas/platica.js",
 "js/vistas/postal.js",
 "js/vistas/prueba.js",
 "js/vistas/receta.js",
 "js/vistas/recetas.js",
 "js/vistas/regiones.js",
 "js/vistas/reglas.js",
 "js/vistas/reto.js",
 "js/vistas/rondas.js",
 "js/vistas/sin-energia.js",
 "js/voz.js",
 "manifest.webmanifest"
];
const LOT_VERSION = '14d92fade7';
const LOTERIA = [
 "assets/loteria/abuela.webp",
 "assets/loteria/abuelo.webp",
 "assets/loteria/aguacate.webp",
 "assets/loteria/arbol.webp",
 "assets/loteria/balero.webp",
 "assets/loteria/cafe.webp",
 "assets/loteria/campana.webp",
 "assets/loteria/canasta.webp",
 "assets/loteria/casa.webp",
 "assets/loteria/cebolla.webp",
 "assets/loteria/chile.webp",
 "assets/loteria/chocolate.webp",
 "assets/loteria/comal.webp",
 "assets/loteria/corazon.webp",
 "assets/loteria/cuchara.webp",
 "assets/loteria/elote.webp",
 "assets/loteria/estrella.webp",
 "assets/loteria/flor.webp",
 "assets/loteria/fresa.webp",
 "assets/loteria/gallo.webp",
 "assets/loteria/gato.webp",
 "assets/loteria/globo.webp",
 "assets/loteria/guitarra.webp",
 "assets/loteria/huevo.webp",
 "assets/loteria/jarrito.webp",
 "assets/loteria/jitomate.webp",
 "assets/loteria/leche.webp",
 "assets/loteria/limon.webp",
 "assets/loteria/luna.webp",
 "assets/loteria/mango.webp",
 "assets/loteria/mariposa.webp",
 "assets/loteria/miel.webp",
 "assets/loteria/molcajete.webp",
 "assets/loteria/nopal.webp",
 "assets/loteria/olla.webp",
 "assets/loteria/pajaro.webp",
 "assets/loteria/pan.webp",
 "assets/loteria/papel-picado.webp",
 "assets/loteria/pastel.webp",
 "assets/loteria/perro.webp",
 "assets/loteria/pez.webp",
 "assets/loteria/pina.webp",
 "assets/loteria/pinata.webp",
 "assets/loteria/platano.webp",
 "assets/loteria/queso.webp",
 "assets/loteria/rebozo.webp",
 "assets/loteria/regalo.webp",
 "assets/loteria/reloj.webp",
 "assets/loteria/sandia.webp",
 "assets/loteria/sol.webp",
 "assets/loteria/sombrero.webp",
 "assets/loteria/taco.webp",
 "assets/loteria/tortillero.webp",
 "assets/loteria/trompo.webp"
];
/*NUCLEO:FIN*/
const FMT = 1; // sube este número solo si cambia el formato de los paquetes (borra los paquetes viejos)
const CORE = `granma-core-${VERSION}`;
const LOT_PREFIX = 'granma-loteria-';
const LOT = `${LOT_PREFIX}${LOT_VERSION}`;   // ilustraciones de la Lotería: caché propio, con la versión de las imágenes
const PKG = 'granma-pkg-';
const ALCANCE = self.registration.scope;
const aUrl = (ruta) => new URL(ruta, ALCANCE).href;

self.addEventListener('install', (ev) => {
  ev.waitUntil((async () => {
    const cache = await caches.open(CORE);
    await cache.addAll(NUCLEO.map((r) => new Request(aUrl(r), { cache: 'reload' })));
    // Primera instalación: entra de una vez. Si ya había una versión funcionando, la nueva ESPERA: se activa cuando la persona
    // toca «Actualizar» (mensaje 'actualizar') o cuando cierra la app. Así nunca se mezclan dos versiones a media sesión.
    if (!self.registration.active) await self.skipWaiting();
  })());
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    for (const nombre of await caches.keys()) {
      const viejoNucleo = nombre.startsWith('granma-core-') && nombre !== CORE;
      const viejoPaquete = nombre.startsWith(PKG) && !nombre.endsWith(`-f${FMT}`);
      const viejaLoteria = nombre.startsWith(LOT_PREFIX) && nombre !== LOT;
      if (viejoNucleo || viejoPaquete || viejaLoteria) await caches.delete(nombre);
    }
    // Respuesta adelantada de navegación: la página empieza a bajar mientras el service worker despierta.
    try { if (self.registration.navigationPreload) await self.registration.navigationPreload.enable(); } catch { /* sin soporte */ }
    // Sin clients.claim(): en la primera visita el service worker NO toma el control de la página que ya está cargando
    // (en WebKit eso puede dejar peticiones colgadas). Controla desde la siguiente vez que se abre; las actualizaciones sí pasan solas.
  })());
});

async function buscar(req) {
  const nombres = (await caches.keys()).filter((n) => n.startsWith('granma-')).sort((a, b) => (b === CORE) - (a === CORE));
  for (const nombre of nombres) {
    const cache = await caches.open(nombre);
    const hit = await cache.match(req);
    if (hit) return { hit, cache, nombre };
  }
  return null;
}

async function revalidar(req, cache) {
  try {
    const res = await fetch(req, { cache: 'no-cache' });
    if (res && res.ok) await cache.put(req, res.clone());
    return res;
  } catch { return null; }
}

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;           // solo lo propio; nada de terceros
  if (url.pathname.includes('/api/')) return;           // la API (proxy de Biblia con licencia) va directo a la red

  ev.respondWith((async () => {
    // Navegación: la app es una sola página; las recetas estáticas se sirven de su caché si existen.
    // Navegación: primero la red (con la respuesta adelantada del navegador si existe), pero NUNCA esperando sin límite:
    // si en 4 s no contesta, se sirve la copia guardada de la página. Así la página nunca queda en blanco esperando.
    if (req.mode === 'navigate') {
      const copia = async () => { const n = await caches.open(CORE); return (await n.match(req, { ignoreSearch: true })) || (await buscar(req))?.hit || (await n.match(aUrl('index.html'))); };
      const red = (async () => { const pre = await ev.preloadResponse; return pre || fetch(req); })();
      const limite = new Promise((ok) => setTimeout(ok, 4000, 'tiempo'));
      try {
        const r = await Promise.race([red, limite]);
        if (r !== 'tiempo' && r) return r;
        const guardada = await copia(); if (guardada) return guardada;
        return await red;                                   // sin copia: se espera a la red (como sin service worker)
      } catch {
        const guardada = await copia();
        return guardada || new Response('Sin internet', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    }
    const encontrado = await buscar(req);
    // Los paquetes que la persona descargó son de una versión fija: se sirven tal cual, sin volver a bajarlos.
    // Código (js/css/html) y paquetes: se sirven tal cual; el código solo cambia con una versión nueva del service worker, para no mezclar archivos viejos con nuevos.
    // Solo los datos sueltos se refrescan en segundo plano.
    if (encontrado) { if (!encontrado.nombre.startsWith(PKG) && !encontrado.nombre.startsWith(LOT_PREFIX) && !/\.(js|css|html)$/.test(url.pathname) && url.pathname !== new URL(ALCANCE).pathname) ev.waitUntil(revalidar(req, encontrado.cache)); return encontrado.hit; }
    try {
      const res = await fetch(req);
      // Solo el núcleo se guarda al navegar; los paquetes se guardan únicamente al descargarlos.
      // Excepción: las ilustraciones de la Lotería se guardan la primera vez que se ven (sin ellas la carta se dibuja con CSS).
      if (res.ok && /\/assets\/loteria\/[^/]+\.webp$/.test(url.pathname)) { const copia = res.clone(); ev.waitUntil(caches.open(LOT).then((c) => c.put(req, copia)).catch(() => {})); }
      return res;
    } catch {
      if (url.pathname.endsWith('.json')) {
        return new Response(JSON.stringify({ sinInternet: true }), { status: 503, headers: { 'Content-Type': 'application/json' } });
      }
      return new Response('', { status: 503 });
    }
  })());
});

// La página pide tomar el control cuando ya abrió y pasaron unos segundos (nunca durante la carga): así la primera visita
// también funciona sin internet sin que el service worker se meta a media carga.
self.addEventListener('message', (ev) => {
  if (ev.data === 'tomar-control') ev.waitUntil(self.clients.claim());
  else if (ev.data === 'precargar-loteria') ev.waitUntil(precargarLoteria());      // al abrir la Lotería: guarda las ilustraciones que falten, de una en una
  else if (ev.data === 'actualizar') ev.waitUntil(self.skipWaiting());            // botón «Actualizar»: la versión nueva entra ya
  else if (ev.data === 'version') ev.ports?.[0]?.postMessage(VERSION);            // para mostrar la versión en el perfil
});

// Guarda las ilustraciones de la Lotería que aún no están (una por una, sin prisa; si falla la red se detiene y la carta se dibuja con CSS).
async function precargarLoteria() {
  const cache = await caches.open(LOT);
  for (const r of LOTERIA) {
    const url = aUrl(r);
    if (await cache.match(url)) continue;
    try { const res = await fetch(url); if (!res.ok) continue; await cache.put(url, res); } catch { return; }
  }
}

// Avisos de Granma (practicar y clase). El servidor solo «toca el timbre» (el aviso llega sin contenido); el texto se arma aquí, en el teléfono,
// con lo que la app dejó anotado: idioma, si le dicen «mijo» o «mija» y si hoy ya practicó. Granma invita, nunca regaña.
const RECORDATORIOS = {
  es: [['Granma te espera ☕', 'Ya está el café, mijo. ¿Platicamos cinco minutitos?'], ['Tu palabra de hoy', 'Mijo, hoy tengo una palabra nueva para ti. Ven tantito.'], ['Cinco minutitos', 'Con poquito diario se llega lejos, mijo. Aquí te espero.'],
    ['La cocina está abierta', 'Mijo, ya prendí el fogón. Ven a practicar un ratito.'], ['Te guardé tu lugar', 'Tu silla está lista, mijo. ¿Seguimos donde nos quedamos?'], ['¿Cómo va tu día?', 'Cuéntame cómo va tu día, mijo. Yo te escucho.']],
  en: [['Granma is waiting ☕', 'The coffee is ready, mijo. Shall we chat for five little minutes?'], ['Your word for today', 'Mijo, I have a new word for you today. Come by for a moment.'], ['Five little minutes', 'A little every day goes a long way, mijo. I am right here.'],
    ['The kitchen is open', 'Mijo, the stove is lit. Come practice for a little while.'], ['I saved your seat', 'Your chair is ready, mijo. Shall we pick up where we left off?'], ['How is your day going?', 'Tell me how your day is going, mijo. I am listening.']],
};
const YA_PRACTICO = { es: ['¡Qué gusto, mijo!', 'Hoy ya practicaste. Descansa, que mañana seguimos.'], en: ['So happy, mijo!', 'You already practiced today. Rest, and we continue tomorrow.'] };
// «Te espero en clase»: Granma invita a la siguiente clase, con el nombre del capítulo que sigue. «clase de cocina e inglés» o «y español».
const CLASE = {
  es: { titulo: 'Granma te espera 👩‍🍳', con: (materia, cap) => `Mijo, te estoy esperando para tu siguiente clase de cocina ${materia}: «${cap}».`, sin: (materia) => `Mijo, te estoy esperando para tu siguiente clase de cocina ${materia}. Ya tengo todo listo.` },
  en: { titulo: 'Granma is waiting 👩‍🍳', con: (materia, cap) => `Mijo, I am waiting for you for your next cooking and ${materia} class: "${cap}".`, sin: (materia) => `Mijo, I am waiting for you for your next cooking and ${materia} class. I have everything ready.` },
};
const MATERIA = { es: { en: 'e inglés', es: 'y español' }, en: { en: 'English', es: 'Spanish' } };
function textoDelRecordatorio(datos, ahora = new Date()) {
  const idioma = datos?.idioma === 'en' ? 'en' : 'es', hoy = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`;
  const dia = Math.floor((Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()) - Date.UTC(ahora.getFullYear(), 0, 0)) / 86400000);
  const [titulo, cuerpo] = datos?.dia === hoy ? YA_PRACTICO[idioma] : RECORDATORIOS[idioma][dia % RECORDATORIOS[idioma].length];
  const trato = (t) => (datos?.trato === 'mija' ? t.replace(/\b([Mm])ijo\b/g, '$1ija') : t);
  return { titulo: trato(titulo), cuerpo: trato(cuerpo) };
}
/** Qué aviso toca a esta hora y este día (si hay dos, «clase»; si no se sabe, el de practicar). */
function tipoQueToca(datos, ahora) {
  const h = datos?.horarios || [], dia = ahora.getDay(), hora = ahora.getHours();
  const toca = h.filter((x) => x.hora === hora && (!Array.isArray(x.dias) || x.dias.includes(dia))).map((x) => x.tipo);
  return toca.includes('clase') ? 'clase' : toca.includes('practicar') || !h.length ? 'practicar' : h[0].tipo;
}
function textoDelAviso(datos, ahora = new Date()) {
  const idioma = datos?.idioma === 'en' ? 'en' : 'es', trato = (t) => (datos?.trato === 'mija' ? t.replace(/\b([Mm])ijo\b/g, '$1ija') : t);
  if (tipoQueToca(datos, ahora) === 'clase') {
    const c = CLASE[idioma], materia = MATERIA[idioma][datos?.aprende === 'es' ? 'es' : 'en'], cap = datos?.siguiente?.[idioma];
    return { titulo: c.titulo, cuerpo: trato(cap ? c.con(materia, cap) : c.sin(materia)), tipo: 'clase' };
  }
  return { ...textoDelRecordatorio(datos, ahora), tipo: 'practicar' };
}
self.addEventListener('push', (ev) => {
  ev.waitUntil((async () => {
    let datos = null; try { const r = await (await caches.open('granma-avisos')).match('datos'); if (r) datos = await r.json(); } catch { /* sin datos: texto general */ }
    const { titulo, cuerpo, tipo } = textoDelAviso(datos);
    // el de clase abre la historia; el de practicar, el inicio
    await self.registration.showNotification(titulo, { body: cuerpo, icon: aUrl('assets/iconos/icon-192.png'), badge: aUrl('assets/iconos/icon-192.png'), tag: 'granma-' + tipo, renotify: true, data: { ir: tipo === 'clase' ? '#/historia' : '#/' } });
  })());
});

// Notificación (del cronómetro o del recordatorio): al tocarla se enfoca la app (o se abre si estaba cerrada).
self.addEventListener('notificationclick', (ev) => {
  ev.notification.close();
  const destino = ALCANCE + (ev.notification.data?.ir || '');
  ev.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (ventanas.length) { const v = ventanas[0]; try { if (ev.notification.data?.ir) await v.navigate(destino); } catch { /* sin permiso para navegar: solo se enfoca */ } return v.focus(); }
    return self.clients.openWindow(destino);
  })());
});
