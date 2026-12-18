# Licencias de `assets/barranca/`

Todo lo que viene de fuera en esta carpeta es de **[Poly Haven](https://polyhaven.com)** y está publicado bajo
**CC0 1.0 (dominio público)**: se puede usar, cambiar y publicar, incluso con fines comerciales, **sin pedir permiso y
sin dar crédito**. Igual lo documentamos aquí, pieza por pieza, porque es lo correcto y para saber de dónde salió cada cosa.
Cada pieza se comprobó contra la API de Poly Haven (`/info/<id>`) al generarla con `scripts/barranca-cc0.py`.

Los originales **no** se suben al repositorio: el script los baja a una carpeta temporal y aquí solo quedan las versiones
reducidas.

| Archivo | Pieza de Poly Haven | Autor | Licencia | Qué se le cambió |
|---|---|---|---|---|
| `cielo.webp` | Kloofendal Overcast (Pure Sky) (`kloofendal_overcast_puresky`) — https://polyhaven.com/a/kloofendal_overcast_puresky | Greg Zaal | CC0 | HDRI 1k reducido a 1024x512, pasado a rango bajo (lineal / escala, sRGB 8 bits, WebP); los 9 coeficientes de iluminación (`sh`) se calculan del original y van en `manifiesto.json` |
| `tex/empedrado-albedo.webp` | Cobblestone Floor 04 (`cobblestone_floor_04`) — https://polyhaven.com/a/cobblestone_floor_04 | Rob Tuytel | CC0 | mapa Diffuse 1k reducido a 512x512 y re-codificado a WebP |
| `tex/empedrado-normal.webp` | Cobblestone Floor 04 (`cobblestone_floor_04`) — https://polyhaven.com/a/cobblestone_floor_04 | Rob Tuytel | CC0 | mapa nor_gl 1k reducido a 512x512 y re-codificado a WebP |
| `tex/empedrado-rugosidad.webp` | Cobblestone Floor 04 (`cobblestone_floor_04`) — https://polyhaven.com/a/cobblestone_floor_04 | Rob Tuytel | CC0 | mapa Rough 1k reducido a 512x512 y re-codificado a WebP |
| `tex/concreto-albedo.webp` | Concrete Floor Worn 001 (`concrete_floor_worn_001`) — https://polyhaven.com/a/concrete_floor_worn_001 | Dimitrios Savva, Rico Cilliers | CC0 | mapa Diffuse 1k reducido a 512x512 y re-codificado a WebP |
| `tex/concreto-normal.webp` | Concrete Floor Worn 001 (`concrete_floor_worn_001`) — https://polyhaven.com/a/concrete_floor_worn_001 | Dimitrios Savva, Rico Cilliers | CC0 | mapa nor_gl 1k reducido a 512x512 y re-codificado a WebP |
| `tex/concreto-rugosidad.webp` | Concrete Floor Worn 001 (`concrete_floor_worn_001`) — https://polyhaven.com/a/concrete_floor_worn_001 | Dimitrios Savva, Rico Cilliers | CC0 | mapa Rough 1k reducido a 512x512 y re-codificado a WebP |
| `tex/oxido-albedo.webp` | Rusty Metal 02 (`rusty_metal_02`) — https://polyhaven.com/a/rusty_metal_02 | Rob Tuytel | CC0 | mapa Diffuse 1k reducido a 512x512 y re-codificado a WebP |
| `tex/oxido-normal.webp` | Rusty Metal 02 (`rusty_metal_02`) — https://polyhaven.com/a/rusty_metal_02 | Rob Tuytel | CC0 | mapa nor_gl 1k reducido a 512x512 y re-codificado a WebP |
| `tex/oxido-rugosidad.webp` | Rusty Metal 02 (`rusty_metal_02`) — https://polyhaven.com/a/rusty_metal_02 | Rob Tuytel | CC0 | mapa Rough 1k reducido a 512x512 y re-codificado a WebP |
| `tex/grava-albedo.webp` | Rocky Gravel (`rocky_gravel`) — https://polyhaven.com/a/rocky_gravel | Dario Barresi, Dimitrios Savva | CC0 | mapa Diffuse 1k reducido a 512x512 y re-codificado a WebP |
| `tex/grava-normal.webp` | Rocky Gravel (`rocky_gravel`) — https://polyhaven.com/a/rocky_gravel | Dario Barresi, Dimitrios Savva | CC0 | mapa nor_gl 1k reducido a 512x512 y re-codificado a WebP |
| `tex/grava-rugosidad.webp` | Rocky Gravel (`rocky_gravel`) — https://polyhaven.com/a/rocky_gravel | Dario Barresi, Dimitrios Savva | CC0 | mapa Rough 1k reducido a 512x512 y re-codificado a WebP |
| `tex/tierra-albedo.webp` | Dry Ground Rocks (`dry_ground_rocks`) — https://polyhaven.com/a/dry_ground_rocks | Rob Tuytel | CC0 | mapa Diffuse 1k reducido a 512x512 y re-codificado a WebP |
| `tex/tierra-normal.webp` | Dry Ground Rocks (`dry_ground_rocks`) — https://polyhaven.com/a/dry_ground_rocks | Rob Tuytel | CC0 | mapa nor_gl 1k reducido a 512x512 y re-codificado a WebP |
| `tex/tierra-rugosidad.webp` | Dry Ground Rocks (`dry_ground_rocks`) — https://polyhaven.com/a/dry_ground_rocks | Rob Tuytel | CC0 | mapa Rough 1k reducido a 512x512 y re-codificado a WebP |
| `modelos/tambo.glb` | Barrel 03 (`barrel_03`) — https://polyhaven.com/a/barrel_03 | Serhii Khromov | CC0 | glTF 1k: unido en una malla y reducido a 1473 triángulos, centrado y con la base en y=0; textura baseColor a 512 px JPEG embebida; sin las demás texturas |
| `modelos/matorral1.glb` | Shrub 03 (`shrub_03`) — https://polyhaven.com/a/shrub_03 | Rico Cilliers | CC0 | glTF 1k: unido en una malla y reducido a 1552 triángulos, centrado y con la base en y=0; textura baseColor a 512 px JPEG embebida; sin las demás texturas |
| `modelos/matorral2.glb` | Shrub 04 (`shrub_04`) — https://polyhaven.com/a/shrub_04 | Rico Cilliers | CC0 | glTF 1k: unido en una malla y reducido a 1552 triángulos, centrado y con la base en y=0; textura baseColor a 512 px JPEG embebida; sin las demás texturas |
| `modelos/roca.glb` | Rock 07 (`rock_07`) — https://polyhaven.com/a/rock_07 | Jenelle van Heerden | CC0 | glTF 1k: unido en una malla y reducido a 1551 triángulos, centrado y con la base en y=0; textura baseColor a 512 px JPEG embebida; sin las demás texturas |

## Lo que es propio (no viene de fuera)

Todo lo demás de la Barranca es código y dibujo propio de Granma Sazón, sin archivos de terceros:

- el motor de dibujo en WebGL2 (`js/barranca/`) y el lector de glTF;
- los árboles, la vegetación dibujada con código y la excursionista;
- la malla ciclónica, los puestos, las lonas, los barandales, los tambos dibujados con código y todo lo demás que sale de
  geometría y sombreadores propios (es lo que se ve mientras llegan las piezas CC0, o si no llegan);
- el relieve del terreno: datos del **INEGI** (Continuo de Elevaciones Mexicano), con su crédito (ver `CREDITS.md`).
