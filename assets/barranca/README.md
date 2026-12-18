# Piezas CC0 de la Barranca

Esta carpeta guarda las piezas **de fuera** que mejoran la escena realista de la Barranca de Huentitán: el cielo, las
texturas de los materiales y unos modelos 3D. Todas vienen de [Poly Haven](https://polyhaven.com) y son **CC0** (dominio
público); el detalle de cada una está en `LICENCIAS.md`.

**La app funciona sin esta carpeta.** La escena sale al instante con lo dibujado con código; estas piezas se cargan después,
en segundo plano, y la mejoran. Si una falta o falla, se queda lo dibujado con código. Con ahorro de datos no se baja nada.
Todo se sirve desde el mismo sitio, nunca desde Poly Haven.

## Qué es cada archivo

| Archivo | Qué es |
|---|---|
| `manifiesto.json` | Índice: qué archivo es cada pieza, su tamaño real y de dónde salió. Lo lee `js/barranca/recursos.js`. |
| `cielo.webp` | Cielo nublado equirectangular de 1024x512 en rango bajo. Se decodifica con `aLineal(texel) * escala`. |
| `tex/<nombre>-albedo.webp` | Color de la superficie (512x512, se repite sin costura). |
| `tex/<nombre>-normal.webp` | Relieve en convención OpenGL (`nor_gl`), sin pasar a sRGB. |
| `tex/<nombre>-rugosidad.webp` | Rugosidad en grises. |
| `modelos/*.glb` | Tambo, dos matorrales y una roca: una sola malla cada uno, con textura JPEG de 512 px embebida, base en y = 0 y centro en x = z = 0. |
| `LICENCIAS.md` | Fila por archivo: pieza, autor, licencia y qué se le cambió. |

Texturas: `empedrado`, `concreto`, `oxido`, `grava` y `tierra`. En `manifiesto.json`, `materiales` dice qué material de la
escena usa cada una y `metros` cuántos metros cubre una repetición.

### Cómo leer el cielo

- La imagen equirectangular tiene arriba hacia +Y; el centro mira hacia -Z; `u = 0.5 + atan2(x, -z) / (2π)` y
  `v = acos(y) / π`.
- `escala` es el valor lineal que corresponde a blanco (percentil 99,5 de la luminancia).
- `sh` son 27 números: 9 coeficientes RGB de la **irradiancia** difusa (ya con la convolución coseno), en este orden:
  `Y00; y, z, x; xy, yz, 3z²-1, xz, x²-y²`. Con ellos, `E(n) = Σ c_k · Y_k(n)` y el difuso es `albedo / π · E(n)`.
  Se calculan del HDR original en flotante, no de la imagen reducida.

## Cómo se regenera

```
pip install --break-system-packages numpy Pillow bpy
python3 scripts/barranca-cc0.py
```

El script descarga los originales a una carpeta temporal fuera del repositorio (nunca se suben), reduce todo y vuelve a
escribir esta carpeta completa, incluidos `manifiesto.json` y `LICENCIAS.md`. Si un modelo no se deja reducir bien, el script lo
deja fuera del manifiesto y lo avisa; la app usa entonces lo dibujado con código.

## Peso

Toda la carpeta pesa menos de 3,5 MB (hoy ronda 1 MB).
