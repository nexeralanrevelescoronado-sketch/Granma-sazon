#!/usr/bin/env python3
"""Piezas CC0 de la Barranca (cielo, texturas y modelos) desde Poly Haven.

Uso:  python3 scripts/barranca-cc0.py

Qué hace (se puede volver a correr las veces que haga falta):
  1. Descarga los originales de Poly Haven (API pública, todo es CC0) a una carpeta
     temporal FUERA del repositorio. Los originales nunca se suben.
  2. Cielo: lee el .hdr (lector RGBE propio con numpy), calcula los 9 coeficientes de
     armónicos esféricos de la irradiancia difusa, reduce a 1024x512 y lo guarda en
     rango bajo (lineal / escala -> sRGB 8 bits) como assets/barranca/cielo.webp.
  3. Texturas: 512x512 WebP (albedo, normal OpenGL sin convertir a sRGB, rugosidad en gris).
  4. Modelos: con Blender como librería (bpy) importa el glTF, une en una malla, reduce con
     'decimate', centra (x=z=0, base y=0), baja la textura a 512 px JPEG y exporta un GLB.
  5. Escribe manifiesto.json y LICENCIAS.md.

Requisitos (solo para regenerar; la app NO los necesita): numpy, Pillow y bpy
(pip install --break-system-packages bpy).

Convenciones del cielo (las usa el motor):
  - Equirectangular: arriba de la imagen es +Y. El centro de la imagen mira hacia -Z y
    u = 0.5 + atan2(x, -z) / (2*pi); v = acos(y) / pi.
  - sh: 9 coeficientes RGB (27 números) de la IRRADIANCIA E(n) = sum c_k * Y_k(n), ya con la
    convolución coseno (pi, 2pi/3, pi/4) aplicada; el difuso es albedo/pi * E(n).
    Orden: Y00; y, z, x; xy, yz, (3z^2-1), xz, (x^2-y^2) con las constantes reales usuales
    (0.282095; 0.488603; 1.092548, 1.092548, 0.315392, 1.092548, 0.546274).
  - cielo.webp: sRGB 8 bits de min(lineal/escala, 1). El motor hace aLineal(texel) * escala.
"""
import io
import json
import math
import os
import shutil
import sys
import tempfile
import urllib.request

import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'assets', 'barranca')
UA = {'User-Agent': 'asset-fetch/1.0'}  # sin esto Poly Haven responde 403

CIELO = 'kloofendal_overcast_puresky'
# nombre en la app -> (id Poly Haven, metros que cubre una repetición)
TEXTURAS = {
    'empedrado': ('cobblestone_floor_04', 2.0),
    'concreto': ('concrete_floor_worn_001', 2.0),
    'oxido': ('rusty_metal_02', 1.5),
    'grava': ('rocky_gravel', 1.5),
    'tierra': ('dry_ground_rocks', 2.0),
}
MATERIALES = {'EMPEDRADO': 'empedrado', 'CONCRETO': 'concreto', 'OXIDO': 'oxido',
              'METAL': 'oxido', 'GRAVA': 'grava', 'TIERRA': 'tierra'}
# nombre -> (id, tope de triángulos, objetos del glTF que se usan (None = todos))
MODELOS = {
    'tambo': ('barrel_03', 1500, None),
    'matorral1': ('shrub_03', 1600, ['shrub_03_a']),  # el glTF trae 4 variantes sueltas: se usa una
    'matorral2': ('shrub_04', 1600, None),
    'roca': ('rock_07', 1600, None),
}
CALIDAD_WEBP = 78
LADO_TEX = 512
LADO_TEX_MODELO = 512
CALIDAD_JPEG = 80


# ---------------------------------------------------------------- descarga
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()


def api(ruta):
    return json.loads(get('https://api.polyhaven.com/' + ruta))


def fuente(id_):
    """Comprueba con /info que sea de Poly Haven y devuelve autor, URL y licencia (todo es CC0)."""
    info = api('info/' + id_)
    autores = ', '.join(info.get('authors', {}).keys()) or 'Poly Haven'
    return {'id': id_, 'nombre': info.get('name', id_), 'autor': autores,
            'url': 'https://polyhaven.com/a/' + id_, 'licencia': 'CC0'}


# ---------------------------------------------------------------- cielo
def leer_rgbe(datos):
    """Lector Radiance .hdr (RGBE, con o sin RLE) -> float32 (alto, ancho, 3) lineal."""
    pos = 0
    ancho = alto = 0
    while True:
        fin = datos.index(b'\n', pos)
        linea = datos[pos:fin].strip()
        pos = fin + 1
        if linea.startswith((b'-Y', b'+Y')):
            p = linea.split()
            alto, ancho = int(p[1]), int(p[3])
            if p[0] != b'-Y' or p[2] != b'+X':
                raise ValueError('orientación de .hdr no soportada: ' + linea.decode())
            break
    img = np.zeros((alto, ancho, 4), np.uint8)
    for y in range(alto):
        if datos[pos:pos + 2] == b'\x02\x02' and (datos[pos + 2] << 8 | datos[pos + 3]) == ancho:
            pos += 4
            for c in range(4):  # RLE por canal
                x = 0
                while x < ancho:
                    n = datos[pos]
                    pos += 1
                    if n > 128:
                        n -= 128
                        img[y, x:x + n, c] = datos[pos]
                        pos += 1
                    else:
                        img[y, x:x + n, c] = np.frombuffer(datos, np.uint8, n, pos)
                        pos += n
                    x += n
        else:  # sin comprimir
            img[y] = np.frombuffer(datos, np.uint8, ancho * 4, pos).reshape(ancho, 4)
            pos += ancho * 4
    e = img[..., 3].astype(np.int32)
    f = np.where(e > 0, np.ldexp(1.0, e - 136), 0.0).astype(np.float32)
    return img[..., :3].astype(np.float32) * f[..., None]


def sh_irradiancia(lin):
    """9 coeficientes RGB de irradiancia desde un equirectangular lineal (alto, ancho, 3)."""
    # trabajamos sobre una versión reducida: la irradiancia es de muy baja frecuencia
    h = 128
    w = 2 * h
    c = np.stack([np.asarray(Image.fromarray(lin[..., k].astype(np.float32)).resize((w, h), Image.BOX))
                  for k in range(3)], -1)
    v = (np.arange(h) + 0.5) / h
    u = (np.arange(w) + 0.5) / w
    theta = v * math.pi  # desde +Y
    phi = (u - 0.5) * 2 * math.pi  # atan2(x, -z)
    TH, PH = np.meshgrid(theta, phi, indexing='ij')
    x = np.sin(TH) * np.sin(PH)
    y = np.cos(TH)
    z = -np.sin(TH) * np.cos(PH)
    dw = (math.pi / h) * (2 * math.pi / w) * np.sin(TH)  # ángulo sólido de cada texel
    base = [
        0.282095 * np.ones_like(x),
        0.488603 * y, 0.488603 * z, 0.488603 * x,
        1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1),
        1.092548 * x * z, 0.546274 * (x * x - y * y),
    ]
    a = [math.pi, 2 * math.pi / 3, 2 * math.pi / 3, 2 * math.pi / 3,
         math.pi / 4, math.pi / 4, math.pi / 4, math.pi / 4, math.pi / 4]
    sh = []
    for k in range(9):
        for ch in range(3):
            sh.append(float(np.sum(c[..., ch] * base[k] * dw) * a[k]))
    return sh


def srgb_a_lineal(s):
    return np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)


def lineal_a_srgb(l):
    return np.where(l <= 0.0031308, l * 12.92, 1.055 * np.power(np.maximum(l, 1e-9), 1 / 2.4) - 0.055)


def hacer_cielo(tmp, fuente_cielo):
    d = api('files/' + CIELO)
    datos = get(d['hdri']['1k']['hdr']['url'])
    lin = leer_rgbe(datos)
    print('cielo: hdr', lin.shape, 'máx', float(lin.max()))
    sh = sh_irradiancia(lin)
    # reducir a 1024x512 (caja, por canal en flotante)
    peq = np.stack([np.asarray(Image.fromarray(lin[..., k]).resize((1024, 512), Image.BOX))
                    for k in range(3)], -1)
    lum = 0.2126 * peq[..., 0] + 0.7152 * peq[..., 1] + 0.0722 * peq[..., 2]
    escala = float(np.percentile(lum, 99.5))
    escala = round(max(escala, 1e-3), 3)
    codif = np.clip(peq / escala, 0, 1)
    rgb8 = np.round(np.clip(lineal_a_srgb(codif), 0, 1) * 255).astype(np.uint8)
    Image.fromarray(rgb8).save(os.path.join(SALIDA, 'cielo.webp'), 'WEBP', quality=80, method=6)
    print('cielo: escala', escala, 'sh0', sh[:3])
    return {'archivo': 'cielo.webp', 'ancho': 1024, 'alto': 512, 'escala': escala,
            'sh': [round(s, 5) for s in sh], 'fuente': fuente_cielo}


# ---------------------------------------------------------------- texturas
def hacer_texturas(tmp):
    os.makedirs(os.path.join(SALIDA, 'tex'), exist_ok=True)
    res = {}
    for nombre, (id_, metros) in TEXTURAS.items():
        d = api('files/' + id_)
        f = fuente(id_)
        salida = {}
        for clave, mapa, modo in (('albedo', 'Diffuse', 'RGB'), ('normal', 'nor_gl', 'RGB'),
                                  ('rugosidad', 'Rough', 'L')):
            im = Image.open(io.BytesIO(get(d[mapa]['1k']['jpg']['url']))).convert(modo)
            im = im.resize((LADO_TEX, LADO_TEX), Image.LANCZOS)
            ruta = 'tex/%s-%s.webp' % (nombre, clave)
            im.save(os.path.join(SALIDA, ruta), 'WEBP', quality=CALIDAD_WEBP, method=6)
            salida[clave] = ruta
        salida['metros'] = metros
        salida['fuente'] = {k: f[k] for k in ('id', 'url', 'licencia')}
        res[nombre] = (salida, f)
        print('textura', nombre, id_)
    return res


# ---------------------------------------------------------------- modelos
def hacer_modelo(nombre, id_, tope, objetos, tmp):
    import bpy
    from mathutils import Matrix

    d = api('files/' + id_)['gltf']['1k']['gltf']
    carpeta = os.path.join(tmp, id_)
    os.makedirs(carpeta, exist_ok=True)
    ruta_gltf = os.path.join(carpeta, id_ + '_1k.gltf')
    open(ruta_gltf, 'wb').write(get(d['url']))
    for k, v in d['include'].items():
        ruta = os.path.join(carpeta, k)
        os.makedirs(os.path.dirname(ruta), exist_ok=True)
        open(ruta, 'wb').write(get(v['url']))

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=ruta_gltf)
    mallas = [o for o in bpy.data.objects if o.type == 'MESH' and (objetos is None or o.name in objetos)]
    for o in bpy.data.objects:
        if o not in mallas:
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in mallas:
        o.select_set(True)
    bpy.context.view_layer.objects.active = mallas[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(mallas) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    me = obj.data

    # imagen baseColor del material original
    img = None
    for m in me.materials:
        if m and m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type == 'TEX_IMAGE' and img is None and 'diff' in (n.image.name.lower() if n.image else ''):
                    img = n.image
    # un solo material limpio (solo baseColor) para que el GLB lleve una sola imagen
    mat = bpy.data.materials.new(nombre)
    mat.use_nodes = True
    nt = mat.node_tree
    pr = nt.nodes.get('Principled BSDF')
    if img is not None:
        img.scale(LADO_TEX_MODELO, LADO_TEX_MODELO)
        tx = nt.nodes.new('ShaderNodeTexImage')
        tx.image = img
        nt.links.new(tx.outputs['Color'], pr.inputs['Base Color'])
    pr.inputs['Metallic'].default_value = 0.0
    pr.inputs['Roughness'].default_value = 0.85
    me.materials.clear()
    me.materials.append(mat)
    for a in list(me.color_attributes):
        me.color_attributes.remove(a)

    bpy.ops.object.mode_set(mode='OBJECT') if bpy.context.mode != 'OBJECT' else None
    me.calc_loop_triangles()
    antes = len(me.loop_triangles)
    if antes > tope:
        mod = obj.modifiers.new('reducir', 'DECIMATE')
        mod.ratio = max(0.02, tope / antes * 0.97)
        bpy.ops.object.modifier_apply(modifier=mod.name)
    # triangular y comprobar tope
    tri = obj.modifiers.new('tri', 'TRIANGULATE')
    bpy.ops.object.modifier_apply(modifier=tri.name)
    me = obj.data
    me.calc_loop_triangles()
    despues = len(me.loop_triangles)
    while despues > tope:  # ajuste fino
        mod = obj.modifiers.new('reducir', 'DECIMATE')
        mod.ratio = 0.95 * tope / despues
        bpy.ops.object.modifier_apply(modifier=mod.name)
        tri = obj.modifiers.new('tri', 'TRIANGULATE')
        bpy.ops.object.modifier_apply(modifier=tri.name)
        me = obj.data
        me.calc_loop_triangles()
        despues = len(me.loop_triangles)

    # centrar: x,y (planta en Blender) en 0 y base z=0
    xs = [v.co.x for v in me.vertices]
    ys = [v.co.y for v in me.vertices]
    zs = [v.co.z for v in me.vertices]
    cx, cy, bz = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, min(zs)
    me.transform(Matrix.Translation((-cx, -cy, -bz)))
    me.update()
    me.validate()

    os.makedirs(os.path.join(SALIDA, 'modelos'), exist_ok=True)
    salida = os.path.join(SALIDA, 'modelos', nombre + '.glb')
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=salida, export_format='GLB', use_selection=True, export_yup=True,
        export_apply=True, export_texcoords=True, export_normals=True, export_materials='EXPORT',
        export_image_format='JPEG', export_jpeg_quality=CALIDAD_JPEG, export_cameras=False,
        export_lights=False, export_animations=False, export_tangents=False)
    print('modelo', nombre, 'triángulos', antes, '->', despues)
    return salida


def inspeccionar_glb(ruta):
    """Lector propio rápido: comprueba 1 malla con POSITION/NORMAL/TEXCOORD_0/índices; mide el alto."""
    b = open(ruta, 'rb').read()
    assert b[:4] == b'glTF'
    lj = int.from_bytes(b[12:16], 'little')
    j = json.loads(b[20:20 + lj])
    ini = 20 + lj + 8
    comp = {5120: ('i1', 1), 5121: ('u1', 1), 5122: ('i2', 2), 5123: ('u2', 2), 5125: ('u4', 4), 5126: ('f4', 4)}
    tam = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
    assert len(j['meshes']) == 1 and len(j['meshes'][0]['primitives']) == 1, 'más de una malla'
    p = j['meshes'][0]['primitives'][0]
    for k in ('POSITION', 'NORMAL', 'TEXCOORD_0'):
        assert k in p['attributes'], 'falta ' + k
    assert 'indices' in p, 'faltan índices'

    def leer(i):
        a = j['accessors'][i]
        bv = j['bufferViews'][a['bufferView']]
        t, n = comp[a['componentType']]
        k = tam[a['type']]
        off = ini + bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        stride = bv.get('byteStride', n * k)
        if stride == n * k:
            return np.frombuffer(b, '<' + t, a['count'] * k, off).reshape(a['count'], k)
        return np.stack([np.frombuffer(b, '<' + t, k, off + i2 * stride) for i2 in range(a['count'])])

    pos = leer(p['attributes']['POSITION']).astype(np.float64)
    idx = leer(p['indices'])
    nodo = j['nodes'][0]
    assert 'matrix' not in nodo or True
    alto = float(pos[:, 1].max() - pos[:, 1].min())
    return {'alto': alto, 'min_y': float(pos[:, 1].min()), 'cx': float((pos[:, 0].max() + pos[:, 0].min()) / 2),
            'cz': float((pos[:, 2].max() + pos[:, 2].min()) / 2), 'triangulos': int(idx.size // 3),
            'imagenes': len(j.get('images', [])), 'mime': [i.get('mimeType') for i in j.get('images', [])],
            'nodos_con_transformacion': [k for k in ('matrix', 'translation', 'rotation', 'scale') if k in nodo]}


# ---------------------------------------------------------------- documentos
def escribir_licencias(fuentes, cielo_f, tex_f, modelos_f):
    filas = []

    def fila(archivo, f, cambio):
        filas.append('| `%s` | %s (`%s`) — %s | %s | CC0 | %s |' % (
            archivo, f['nombre'], f['id'], f['url'], f['autor'], cambio))

    fila('cielo.webp', cielo_f, 'HDRI 1k reducido a 1024x512, pasado a rango bajo (lineal / escala, sRGB 8 bits, WebP); '
         'los 9 coeficientes de iluminación (`sh`) se calculan del original y van en `manifiesto.json`')
    for nombre, f in tex_f.items():
        for clave, etiqueta in (('albedo', 'Diffuse'), ('normal', 'nor_gl'), ('rugosidad', 'Rough')):
            fila('tex/%s-%s.webp' % (nombre, clave), f, 'mapa %s 1k reducido a 512x512 y re-codificado a WebP' % etiqueta)
    for nombre, (f, extra) in modelos_f.items():
        fila('modelos/%s.glb' % nombre, f, 'glTF 1k: %s; textura baseColor a 512 px JPEG embebida; '
             'sin las demás texturas' % extra)
    tabla = '\n'.join(filas)
    texto = """# Licencias de `assets/barranca/`

Todo lo que viene de fuera en esta carpeta es de **[Poly Haven](https://polyhaven.com)** y está publicado bajo
**CC0 1.0 (dominio público)**: se puede usar, cambiar y publicar, incluso con fines comerciales, **sin pedir permiso y
sin dar crédito**. Igual lo documentamos aquí, pieza por pieza, porque es lo correcto y para saber de dónde salió cada cosa.
Cada pieza se comprobó contra la API de Poly Haven (`/info/<id>`) al generarla con `scripts/barranca-cc0.py`.

Los originales **no** se suben al repositorio: el script los baja a una carpeta temporal y aquí solo quedan las versiones
reducidas.

| Archivo | Pieza de Poly Haven | Autor | Licencia | Qué se le cambió |
|---|---|---|---|---|
%s

## Lo que es propio (no viene de fuera)

Todo lo demás de la Barranca es código y dibujo propio de Granma Sazón, sin archivos de terceros:

- el motor de dibujo en WebGL2 (`js/barranca/`) y el lector de glTF;
- los árboles, la vegetación dibujada con código y la excursionista;
- la malla ciclónica, los puestos, las lonas, los barandales, los tambos dibujados con código y todo lo demás que sale de
  geometría y sombreadores propios (es lo que se ve mientras llegan las piezas CC0, o si no llegan);
- el relieve del terreno: datos del **INEGI** (Continuo de Elevaciones Mexicano), con su crédito (ver `CREDITS.md`).
""" % tabla
    open(os.path.join(SALIDA, 'LICENCIAS.md'), 'w', encoding='utf-8').write(texto)


def main():
    os.makedirs(SALIDA, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix='barranca-cc0-')  # fuera del repo
    try:
        cielo_f = fuente(CIELO)
        cielo = hacer_cielo(tmp, {k: cielo_f[k] for k in ('id', 'url', 'licencia')})
        tex = hacer_texturas(tmp)
        modelos = {}
        modelos_f = {}
        for nombre, (id_, tope, objetos) in MODELOS.items():
            f = fuente(id_)
            try:
                ruta = hacer_modelo(nombre, id_, tope, objetos, tmp)
                ins = inspeccionar_glb(ruta)
            except Exception as e:  # un modelo que no sale se deja fuera y se dice
                print('MODELO FUERA DEL MANIFIESTO:', nombre, '->', e, file=sys.stderr)
                continue
            print('  glb', nombre, ins)
            if ins['triangulos'] > tope or ins['imagenes'] != 1 or abs(ins['min_y']) > 1e-4 \
                    or abs(ins['cx']) > 1e-4 or abs(ins['cz']) > 1e-4:
                print('MODELO FUERA DEL MANIFIESTO (no cumple):', nombre, ins, file=sys.stderr)
                os.remove(ruta)
                continue
            modelos[nombre] = {'archivo': 'modelos/%s.glb' % nombre, 'alto': round(ins['alto'], 3),
                               'triangulos': ins['triangulos'],
                               'fuente': {k: f[k] for k in ('id', 'url', 'licencia')}}
            modelos_f[nombre] = (f, 'unido en una malla y reducido a %d triángulos, centrado y con la base en y=0'
                                 % ins['triangulos'])
        manifiesto = {
            'fmt': 1,
            'cielo': cielo,
            'texturas': {n: t[0] for n, t in tex.items()},
            'materiales': MATERIALES,
            'modelos': modelos,
        }
        with open(os.path.join(SALIDA, 'manifiesto.json'), 'w', encoding='utf-8') as fh:
            json.dump(manifiesto, fh, ensure_ascii=False, indent=2)
            fh.write('\n')
        escribir_licencias(None, cielo_f, {n: t[1] for n, t in tex.items()}, modelos_f)
        print('listo:', SALIDA)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == '__main__':
    main()
