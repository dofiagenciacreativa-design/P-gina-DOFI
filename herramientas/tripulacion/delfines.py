"""
La tripulación de DOFI: delfines de traje, modelados por código en Blender.

Uso (desde la raíz del proyecto):
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup \
     -P herramientas/tripulacion/delfines.py -- <carpeta de salida> <personaje,...|todos> [alto] [muestras]

Personajes: capitan (CEO), trafficker, community, editor, planner, crm (cuentas), ia,
y en espejo trafficker-der y crm-izq (banners del Inicio).
Cada uno sale en PNG con fondo transparente. El cuerpo es UNA superficie que
recorre la columna (de la cola al pico); el traje es la misma superficie un
poco más afuera, por eso le queda a la medida.
"""
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
SALIDA = os.path.abspath(args[0]) if args else os.getcwd()
QUIENES = args[1] if len(args) > 1 else "todos"
ALTO = int(args[2]) if len(args) > 2 else 700
MUESTRAS = int(args[3]) if len(args) > 3 else 24
RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))

# ------------------------------------------------------------------ colores
def lin(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c) + (1.0,)

MORADO, NARANJA, NOCHE, CREMA = "#5a38b8", "#f47b20", "#1d1145", "#fff4e6"

def material(nombre, color, rugoso=0.5, metal=0.0, brillo=0.0, capa=0.0, emite=None, fuerza=0.0, tela=False):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    def pon(k, v):
        if k in b.inputs: b.inputs[k].default_value = v
    pon("Base Color", lin(color)); pon("Roughness", rugoso); pon("Metallic", metal)
    pon("Coat Weight", capa); pon("Coat Roughness", 0.12)
    if tela:
        pon("Sheen Weight", 0.55); pon("Sheen Roughness", 0.4); pon("Sheen Tint", lin("#ffd9b8"))
        nt = m.node_tree
        r = nt.nodes.new("ShaderNodeTexNoise"); r.inputs["Scale"].default_value = 140
        bu = nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = 0.09
        nt.links.new(r.outputs[0], bu.inputs["Height"]); nt.links.new(bu.outputs[0], b.inputs["Normal"])
    if emite:
        pon("Emission Color", lin(emite)); pon("Emission Strength", fuerza)
    return m

def material_imagen(nombre, ruta, fuerza=1.0, fondo=None, recorta=None):
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(ruta); t.extension = "CLIP"
    if recorta:
        uv, mp = nt.nodes.new("ShaderNodeTexCoord"), nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Location"].default_value[0] = recorta[0]; mp.inputs["Scale"].default_value[0] = recorta[1] - recorta[0]
        nt.links.new(uv.outputs["UV"], mp.inputs["Vector"]); nt.links.new(mp.outputs["Vector"], t.inputs["Vector"])
    if fondo:
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"
        mx.inputs[6].default_value = lin(fondo)
        nt.links.new(t.outputs["Alpha"], mx.inputs[0]); nt.links.new(t.outputs["Color"], mx.inputs[7])
        nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    else:
        nt.links.new(t.outputs["Color"], b.inputs["Base Color"])
        nt.links.new(t.outputs["Color"], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = fuerza
    b.inputs["Roughness"].default_value = 0.35
    return m

def piel(nombre, lomo, panza):
    """Lomo morado grisáceo y panza clara, con el borde suave."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    a = nt.nodes.new("ShaderNodeVertexColor"); a.layer_name = "panza"
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"
    mx.inputs[6].default_value = lin(lomo); mx.inputs[7].default_value = lin(panza)
    nt.links.new(a.outputs["Color"], mx.inputs[0]); nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.36
    for k, v in (("Coat Weight", 0.45), ("Coat Roughness", 0.16), ("Subsurface Weight", 0.12), ("Subsurface Scale", 0.08)):
        if k in b.inputs: b.inputs[k].default_value = v
    return m

# ------------------------------------------------------------------ mallas
def objeto(nombre, vs, fs, mat, colores=None, suave=True, padre=None, subdividir=0, grosor=0.0, bisel=0.0):
    me = bpy.data.meshes.new(nombre)
    me.from_pydata([tuple(map(float, v)) for v in vs], [], fs); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    if colores is not None:
        c = me.color_attributes.new("panza", "FLOAT_COLOR", "POINT")
        for i, k in enumerate(colores): c.data[i].color = (k, k, k, 1)
    o = bpy.data.objects.new(nombre, me); bpy.context.collection.objects.link(o)
    if suave:
        for p in me.polygons: p.use_smooth = True
    if mat: me.materials.append(mat)
    if grosor:
        s = o.modifiers.new("g", "SOLIDIFY"); s.thickness = grosor; s.offset = 1
    if bisel:
        s = o.modifiers.new("b", "BEVEL"); s.width = bisel; s.segments = 4; s.limit_method = "ANGLE"
    if subdividir:
        s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = subdividir
    if padre: o.parent = padre
    return o

def tubo(anillos, cerrar=(True, True), abierto=False):
    """Une anillos de puntos. `abierto`: la tira no da la vuelta completa."""
    n = len(anillos[0]); vs = [p for a in anillos for p in a]; fs = []
    for i in range(len(anillos) - 1):
        for j in range(n - 1 if abierto else n):
            k = (j + 1) % n
            fs.append((i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j))
    for lado, i in ((0, 0), (1, len(anillos) - 1)):
        if cerrar[lado] and not abierto:
            c = len(vs); vs.append(np.mean(anillos[i], axis=0))
            for j in range(n):
                k = (j + 1) % n
                fs.append((c, i * n + k, i * n + j) if lado == 0 else (c, i * n + j, i * n + k))
    return vs, fs

def pchip(x, y):
    """Interpolación suave que no se pasa de los puntos."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    h = np.diff(x); d = np.diff(y) / h; m = np.zeros_like(y)
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0:
            a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    m[0], m[-1] = d[0], d[-1]
    def f(t):
        t = float(np.clip(t, x[0], x[-1])); i = int(min(np.searchsorted(x, t, "right") - 1, len(h) - 1))
        s = (t - x[i]) / h[i]
        return ((1 + 2 * s) * (1 - s) ** 2 * y[i] + s * (1 - s) ** 2 * h[i] * m[i]
                + s * s * (3 - 2 * s) * y[i + 1] + s * s * (s - 1) * h[i] * m[i + 1])
    return f

def curva(pts):
    """Curva suave por los puntos (Catmull-Rom), t de 0 a 1."""
    p = np.asarray(pts, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); n = len(p) - 3
    def f(t):
        q = min(max(t, 0), 1) * n; i = min(int(q), n - 1); s = q - i; a, b, c, d = p[i:i + 4]
        return 0.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (3 * b - a - 3 * c + d) * s ** 3)
    return f

def uni(v): v = np.asarray(v, float); return v / (np.linalg.norm(v) + 1e-9)
def sua(a, b, x): t = min(max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t)

# ------------------------------------------------------------------ cuerpo
#        s     y      z     ancho  fondo
COLUMNA = [
    (0.00, 0.74, 0.12, 0.085, 0.10),
    (0.09, 0.50, 0.17, 0.125, 0.15),
    (0.18, 0.25, 0.35, 0.21, 0.23),
    (0.29, 0.06, 0.68, 0.365, 0.35),
    (0.40, 0.00, 1.06, 0.475, 0.445),
    (0.52, 0.01, 1.46, 0.475, 0.43),
    (0.62, 0.02, 1.80, 0.425, 0.40),
    (0.71, -0.04, 2.13, 0.475, 0.465),
    (0.79, -0.24, 2.36, 0.500, 0.475),
    (0.86, -0.50, 2.40, 0.415, 0.370),
    (0.905, -0.69, 2.335, 0.275, 0.225),
    (0.94, -0.83, 2.285, 0.185, 0.130),
    (0.975, -0.99, 2.27, 0.140, 0.098),
    (1.00, -1.11, 2.275, 0.085, 0.060),
]

class Cuerpo:
    def __init__(self, giro=0.0, inclina=0.0):
        c = np.array(COLUMNA); s = c[:, 0]
        self.y, self.z, self.a, self.b = (pchip(s, c[:, k]) for k in (1, 2, 3, 4))
        # suaviza la columna para que no se quiebre entre puntos
        u = np.linspace(0, 1, 201)
        for nombre in ("y", "z"):
            v = np.array([getattr(self, nombre)(t) for t in u])
            for _ in range(60): v[1:-1] = v[1:-1] * 0.5 + (v[:-2] + v[2:]) * 0.25
            setattr(self, nombre, (lambda uu, vv: lambda t: float(np.interp(t, uu, vv)))(u, v))
        self.giro, self.inclina = giro, inclina

    def marco(self, s):
        e = 0.006
        p = np.array([0, self.y(s), self.z(s)])
        t = uni([0, self.y(min(s + e, 1)) - self.y(max(s - e, 0)), self.z(min(s + e, 1)) - self.z(max(s - e, 0))])
        x = np.array([1.0, 0, 0]); n = np.cross(x, t)          # n: hacia el vientre
        k = sua(0.55, 0.80, s)
        if self.giro or self.inclina:
            piv = np.array([0, 0.02, 1.85])
            R = np.array((Matrix.Rotation(self.giro * k, 3, "Z") @ Matrix.Rotation(self.inclina * k, 3, "Y")))
            p, t, x, n = piv + R @ (p - piv), R @ t, R @ x, R @ n
        return p, t, x, n

    def punto(self, s, v, fuera=0.0):
        """v: 0 = vientre (frente), ±pi = lomo."""
        p, _, x, n = self.marco(s); a, b = self.a(s) + fuera, self.b(s) + fuera
        return p + x * math.sin(v) * a + n * math.cos(v) * b

    def normal(self, s, v):
        e = 0.004
        ds = self.punto(min(s + e, 1), v) - self.punto(max(s - e, 0), v)
        dv = self.punto(s, v + 0.01) - self.punto(s, v - 0.01)
        n = uni(np.cross(dv, ds)); p = self.marco(s)[0]
        return n if np.dot(n, self.punto(s, v) - p) > 0 else -n

def lamina(contorno, grueso, base, eje_u, eje_v, eje_n):
    """Aleta: contorno en 2D (u, v) con el centro grueso y los bordes finos."""
    base, eu, ev, en = (np.asarray(q, float) for q in (base, eje_u, eje_v, eje_n))
    f = curva(contorno); pts = np.array([f(t) for t in np.linspace(0, 1, 56)])
    c = pts.mean(axis=0); vs, fs = [], []; aros = [1.0, 0.93, 0.75, 0.45, 0.15]
    for cara in (1, -1):
        ini = len(vs)
        for r in aros:
            for q in pts:
                w = c + (q - c) * r; h = grueso * math.sqrt(max(0, 1 - r ** 2.4)) * cara
                vs.append(base + eu * w[0] + ev * w[1] + en * h)
        n = len(pts)
        for i in range(len(aros) - 1):
            for j in range(n):
                k = (j + 1) % n; q = (ini + i * n + j, ini + i * n + k, ini + (i + 1) * n + k, ini + (i + 1) * n + j)
                fs.append(q if cara > 0 else q[::-1])
        fs.append(tuple(ini + (len(aros) - 1) * n + j for j in range(n))[::cara])
    return vs, fs

class Delfin:
    def __init__(self, nombre, traje, corbata=NARANJA, solapa=None, camisa="#ffffff", boton=None, giro=0.0, inclina=0.0, tela=True, lomo="#6f63a3"):
        self.raiz = bpy.data.objects.new(nombre, None); bpy.context.collection.objects.link(self.raiz)
        self.c = Cuerpo(giro, inclina)
        self.m_piel = piel(nombre + "_piel", lomo, "#f6edf8")
        self.m_traje = material(nombre + "_traje", traje, 0.78, tela=tela)
        self.m_solapa = material(nombre + "_solapa", solapa or traje, 0.55 if solapa else 0.7, tela=not solapa)
        self.m_camisa = material(nombre + "_camisa", camisa, 0.75)
        self.m_corbata = material(nombre + "_corbata", corbata, 0.42, tela=True)
        self.m_boton = material(nombre + "_boton", boton or NOCHE, 0.3, metal=0.9 if boton else 0.0)
        self.m_oscuro = material(nombre + "_oscuro", "#1a1030", 0.35)
        self.cuerpo(); self.cara(); self.traje()

    def o(self, nombre, vf, mat, **k):
        return objeto(nombre, vf[0], vf[1], mat, padre=self.raiz, **k)

    def cuerpo(self):
        c, an, col = self.c, [], []
        S = np.concatenate([np.linspace(0, 0.62, 40), np.linspace(0.63, 1, 64)]); N = 72
        for s in S:
            an.append([c.punto(s, 2 * math.pi * j / N) for j in range(N)])
            borde = 1.15 + 0.42 * sua(0.55, 0.72, s) - 0.30 * sua(0.80, 0.93, s) + 0.28 * sua(0.93, 1, s)
            for j in range(N):
                v = 2 * math.pi * j / N; v = min(v, 2 * math.pi - v)
                col.append(1 - sua(borde - 0.10, borde + 0.10, v))
        vs, fs = tubo(an); col += [0.4, 0.8]
        # punta del pico redonda
        p, t, *_ = c.marco(1); vs[-1] = p + t * 0.055
        self.o("cuerpo", (vs, fs), self.m_piel, colores=col, subdividir=1)
        # aleta dorsal
        p, t, x, n = c.marco(0.47)
        vf = lamina([(-.24, 0), (-.17, .20), (-.02, .40), (.16, .47), (.10, .30), (.12, .14), (.24, 0), (0, -.08), (-.24, 0)], 0.05,
                    p - n * 0.36, -t, -n, x)
        self.o("dorsal", vf, self.m_piel, colores=[0] * len(vf[0]))
        # cola
        p, t, x, n = c.marco(0.0)
        for lado in (1, -1):
            vf = lamina([(-.04, .06), (.10, -.10), (.34, -.27), (.60, -.34), (.72, -.27), (.55, -.10), (.34, .02), (.12, .13), (-.04, .06)], 0.05,
                        p + t * 0.05, x * lado, t, n)
            self.o("cola", vf, self.m_piel, colores=[0] * len(vf[0]))

    def cara(self):
        c = self.c
        blanco = material("blanco_ojo", "#ffffff", 0.12, capa=0.6); iris = material("iris", "#2a1758", 0.08, capa=1.0)
        luz = material("luz_ojo", "#ffffff", 0.2, emite="#ffffff", fuerza=2.0)
        for l in (1, -1):
            if l * c.giro > 0: continue  # el ojo del lado oculto solo asomaría como un punto suelto
            p, n, frente, arriba, lateral = self.ojo(l)
            def bola(nom, centro, r, mat, escala=(1, 1, 1)):
                bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=1)
                o = bpy.context.object; o.name = nom
                M = Matrix([list(lateral) + [0], list(arriba) + [0], list(frente) + [0], [0, 0, 0, 1]]).transposed()
                o.matrix_world = Matrix.Translation(Vector(centro)) @ M @ Matrix.Diagonal((r * escala[0], r * escala[1], r * escala[2], 1))
                bpy.ops.object.shade_smooth(); o.data.materials.append(mat); o.parent = self.raiz; return o
            q = p - n * 0.035
            bola("ojo", q, 0.118, blanco, (0.92, 1.12, 0.62))
            bola("iris", q + frente * 0.034 - arriba * 0.004, 0.088, iris, (0.92, 1.1, 0.56))
            bola("brillo", q + frente * 0.074 + arriba * 0.040 + np.array([0.030, 0, 0]), 0.023, luz, (1, 1, 0.6))
            bola("brillo2", q + frente * 0.077 - arriba * 0.038 - np.array([0.022, 0, 0]), 0.011, luz, (1, 1, 0.6))
            # ceja (la del lado que no se ve asomaría por encima de la cabeza)
            if l * c.giro <= 0:
              pts = [q + arriba * (0.166 + 0.024 * math.sin(math.pi * k)) + lateral * (k - 0.5) * 0.17 + frente * 0.028 for k in np.linspace(0, 1, 9)]
              self.cordon("ceja", pts, 0.017, self.m_oscuro)
            # sonrisa
            pts = []
            for k in np.linspace(0, 1, 26):
                s = 0.995 - 0.150 * k; w = l * (1.30 + 0.05 * k + 0.30 * k ** 3.2)
                pts.append(c.punto(s, w, 0.002))
            self.cordon("sonrisa", pts, 0.0105, self.m_oscuro)

    def ojo(self, l):
        c = self.c; s, v = 0.838, l * 1.74
        p, n = c.punto(s, v), c.normal(s, v); frente = uni(uni(n) + c.marco(0.9)[1] * 0.62)
        arriba = uni(np.cross(np.cross(frente, [0, 0, 1]), frente)); return p, n, frente, arriba, np.cross(frente, arriba)

    def cordon(self, nom, pts, r, mat, punta=True):
        pts = [np.asarray(p, float) for p in pts]; an = []
        for i, p in enumerate(pts):
            t = uni(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]); a = uni(np.cross(t, [0.31, 0.2, 0.93])); b = np.cross(t, a)
            k = i / (len(pts) - 1); q = r * (min(1, 0.35 + 5 * min(k, 1 - k)) if punta else 1)
            an.append([p + (a * math.cos(j * math.pi / 5) + b * math.sin(j * math.pi / 5)) * q for j in range(10)])
        return self.o(nom, tubo(an), mat)

    def traje(self):
        c = self.c; bajo, alto, boton = 0.325, 0.635, 0.445
        def abre(s):  # medio ángulo que deja ver la camisa
            if s < boton: return 0.02 + 0.20 * sua(boton, bajo, s)
            return 0.02 + 0.82 * ((s - boton) / (alto - boton)) ** 0.85
        def fuera(s): return 0.036 + 0.045 * sua(0.42, bajo, s) - 0.010 * sua(0.58, alto, s)
        S = np.linspace(bajo, alto, 34); an = []
        for s in S:
            a = abre(s); an.append([c.punto(s, v, fuera(s)) for v in np.linspace(a, 2 * math.pi - a, 84)])
        self.o("saco", tubo(an, abierto=True), self.m_traje, grosor=0.022, subdividir=1)
        # camisa
        an = [[c.punto(s, v, 0.018) for v in np.linspace(-1.25, 1.25, 40)] for s in np.linspace(0.40, 0.645, 22)]
        self.o("camisa", tubo(an, abierto=True), self.m_camisa, grosor=0.006)
        # cuello de la camisa: dos puntas que doblan hacia afuera
        for l in (1, -1):
            an = []
            for k in np.linspace(0, 1, 18):
                v = l * (0.06 + 2.9 * k); baja = 0.052 * (1 - sua(0, 0.30, k)) + 0.020
                an.append([c.punto(0.650, v, 0.020), c.punto(0.642, v, 0.056), c.punto(0.636 - baja, v + l * 0.10 * (1 - sua(0, .3, k)), 0.074)])
            self.o("cuello", tubo(an, abierto=True), self.m_camisa, grosor=0.008, subdividir=1)
        # solapas
        for l in (1, -1):
            an = []
            for s in np.linspace(boton + 0.004, alto - 0.004, 26):
                k = (s - boton) / (alto - boton); w = 0.40 * math.sin(min(k * 1.25, 1) * math.pi * 0.5) * (1 - 0.30 * sua(0.72, 0.80, k)) + 0.015
                a = abre(s); an.append([c.punto(s, l * (a + w * j), fuera(s) + (0.026 + 0.014 * math.sin(j * math.pi)) * (1 - 0.75 * sua(0.86, 1, k))) for j in np.linspace(-0.03, 1, 8)])
            self.o("solapa", tubo(an, abierto=True), self.m_solapa, grosor=0.012)
        # corbata: nudo y pala
        an = []
        for s, w in ((0.632, .085), (0.622, .105), (0.606, .070), (0.603, .060)):
            an.append([c.punto(s, v, 0.058 + 0.022 * math.cos(v / w * 1.4)) for v in np.linspace(-w, w, 9)])
        self.o("nudo", tubo(an, abierto=True), self.m_corbata, grosor=0.012, subdividir=1)
        an = []
        for s in np.linspace(0.604, 0.425, 20):
            k = (0.604 - s) / 0.18; w = 0.058 + 0.085 * k; an.append([c.punto(s, v, 0.036 + 0.012 * math.cos(v / w * 1.4)) for v in np.linspace(-w, w, 9)])
        self.o("corbata", tubo(an, abierto=True), self.m_corbata, grosor=0.010)
        # botones
        for s, v in ((boton - 0.008, 0.0), (boton - 0.052, 0.03)):
            p, n = c.punto(s, v, fuera(s) + 0.030), c.normal(s, v); self.disco("boton", p, n, 0.030, 0.014, self.m_boton)
        # pañuelo del bolsillo
        an = [[c.punto(s, v, 0.066) for v in np.linspace(0.74, 1.0, 6)] for s in (0.533, 0.545, 0.556 )]
        self.o("panuelo", tubo(an, abierto=True), self.m_corbata, grosor=0.008)

    def disco(self, nom, p, n, r, h, mat, seg=40, bisel=0.004):
        n = uni(n); a = uni(np.cross(n, [0.1, 0.2, 0.97])); b = np.cross(n, a)
        an = [[p + n * z + (a * math.cos(2 * math.pi * j / seg) + b * math.sin(2 * math.pi * j / seg)) * r for j in range(seg)] for z in (0, h)]
        return self.o(nom, tubo(an), mat, bisel=bisel)

    def brazo(self, puntos, plano=(0, 0, 1), punta=1.0):
        """Aleta con manga: hombro, codo, muñeca y punta."""
        f = curva(puntos); anc = pchip([0, .18, .45, .68, .84, .95, 1], [.155, .165, .150, .150, .125, .070, .012])
        gru = pchip([0, .18, .45, .68, .84, .95, 1], [.150, .150, .115, .066, .044, .028, .008])
        def aro(t, mas=0.0, n=36):
            p = f(t); d = uni(f(min(t + .01, 1)) - f(max(t - .01, 0))); w = uni(np.cross(d, np.cross(np.asarray(plano, float), d))); g = np.cross(d, w)
            a, b = anc(t) * punta + mas, gru(t) + mas
            return [p + w * math.cos(2 * math.pi * j / n) * a + g * math.sin(2 * math.pi * j / n) * b for j in range(n)]
        an = [aro(t) for t in np.linspace(0.30, 1, 40)]
        self.o("aleta", tubo(an), self.m_piel, colores=[0.0] * (36 * 40 + 2), subdividir=1)
        an = [aro(t, 0.030 + 0.010 * math.sin(t * 34) * sua(0, .3, t)) for t in np.linspace(0, 0.56, 30)]
        self.o("manga", tubo(an, cerrar=(True, False)), self.m_traje, grosor=-0.014, subdividir=1)
        an = [aro(t, 0.020) for t in np.linspace(0.52, 0.605, 6)]
        self.o("puno", tubo(an, cerrar=(False, False)), self.m_camisa, grosor=-0.012, subdividir=1)
        return f

# ------------------------------------------------------------------ utilería
def orienta(o, donde, z, y=(0, 0, 1)):
    """Pone el eje Z local del objeto hacia `z`, con `y` hacia arriba."""
    z = uni(z); x = uni(np.cross(y, z)); y = np.cross(z, x)
    o.matrix_world = Matrix.Translation(Vector(donde)) @ Matrix([[x[0], y[0], z[0], 0], [x[1], y[1], z[1], 0], [x[2], y[2], z[2], 0], [0, 0, 0, 1]])

def torno(d, nom, perfil, mat, donde, eje, seg=64, bisel=0.0):
    """Sólido de revolución: perfil [(z, radio)]."""
    eje = uni(eje); a = uni(np.cross(eje, [0.11, 0.23, 0.96])); b = np.cross(eje, a); donde = np.asarray(donde, float)
    an = [[donde + eje * z + (a * math.cos(2 * math.pi * j / seg) + b * math.sin(2 * math.pi * j / seg)) * r for j in range(seg)] for z, r in perfil]
    return d.o(nom, tubo(an), mat, bisel=bisel)

def tabla(d, nom, ancho, alto, grueso, mat, donde, z, y=(0, 0, 1), radio=0.03, pantalla=None, margen=0.03):
    """Tablero de esquinas redondas (tableta, portátil); `pantalla` en la cara +Z."""
    pts = []
    for cx, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for k in range(9):
            a = math.radians(a0 + 90 * k / 8); pts.append((cx * (ancho / 2 - radio) + radio * math.cos(a), cy * (alto / 2 - radio) + radio * math.sin(a)))
    n = len(pts); vs = [(x, y_, -grueso / 2) for x, y_ in pts] + [(x, y_, grueso / 2) for x, y_ in pts]
    fs = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)]
    o = objeto(nom, vs, fs, mat, suave=False, bisel=min(0.008, grueso * 0.3), padre=d.raiz); orienta(o, donde, z, y)
    if pantalla:
        a, h = ancho / 2 - margen, alto / 2 - margen
        me = bpy.data.meshes.new("p"); me.from_pydata([(-a, -h, 0), (a, -h, 0), (a, h, 0), (-a, h, 0)], [], [(0, 1, 2, 3)])
        uv = me.uv_layers.new()
        for i, q in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): uv.data[i].uv = q
        s = bpy.data.objects.new("pantalla", me); bpy.context.collection.objects.link(s); me.materials.append(pantalla); s.parent = d.raiz
        orienta(s, np.asarray(donde, float) + uni(z) * (grueso / 2 + 0.002), z, y)
    return o

def dibujos():
    """Lo que se ve en las pantallas (se dibuja con el propio Python de Blender, sin letras)."""
    dir_ = os.path.join(SALIDA, "_pantallas"); os.makedirs(dir_, exist_ok=True)
    def guarda(nom, img):
        h, w, _ = img.shape; im = bpy.data.images.new(nom, w, h, alpha=True); im.pixels = np.concatenate([img[::-1], np.ones((h, w, 1))], 2).astype("f").ravel()
        r = os.path.join(dir_, nom + ".png"); im.filepath_raw = r; im.file_format = "PNG"; im.save(); return r
    def c(h): h = h.lstrip("#"); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    W, H = 640, 460; Y, X = np.mgrid[0:H, 0:W].astype(float)
    def caja(im, x0, y0, x1, y1, col, r=10):
        dx = np.maximum(np.maximum(x0 + r - X, X - (x1 - r)), 0); dy = np.maximum(np.maximum(y0 + r - Y, Y - (y1 - r)), 0)
        k = np.clip(r - np.hypot(dx, dy) + .5, 0, 1)[..., None]; im[:] = im * (1 - k) + c(col) * k
    # resultados: barras que suben y su línea
    im = np.ones((H, W, 3)) * c("#fff8ef"); caja(im, 34, 32, 250, 58, MORADO, 13); caja(im, 34, 74, 160, 90, "#d9cdf5", 8)
    alt = [70, 104, 92, 150, 186, 250]
    for i, a in enumerate(alt): caja(im, 44 + i * 96, 412 - a, 108 + i * 96, 412, NARANJA if i == 5 else ("#8d6fe0" if i % 2 else MORADO), 12)
    xs = [76 + i * 96 for i in range(6)]; ys = [412 - a - 34 for a in alt]; lin_ = np.interp(X, xs, ys)
    pend = np.gradient(lin_, axis=1); k = np.clip(6 - np.abs(Y - lin_) / np.hypot(1, pend), 0, 1) * ((X > 76) & (X < 556)); im = im * (1 - k[..., None]) + c("#ff9b4a") * k[..., None]
    for x, y in zip(xs, ys): caja(im, x - 13, y - 13, x + 13, y + 13, NARANJA, 13)
    r1 = guarda("resultados", im)
    # embudo de ventas
    im = np.ones((H, W, 3)) * c("#fff8ef")
    for i, (a, col) in enumerate(((270, "#cdbdf5"), (205, "#8d6fe0"), (140, MORADO), (82, NARANJA))):
        y0 = 44 + i * 98; an = a - (a - [205, 140, 82, 60][i]) * np.clip((Y - y0) / 84, 0, 1); k = (np.abs(X - 320) < an) & (Y > y0) & (Y < y0 + 84); im[k] = c(col)
    r2 = guarda("embudo", im)
    # claqueta: pizarra con sus renglones, y la regleta a rayas
    im = np.ones((H, W, 3)) * c("#1c1236")
    for y in (120, 230, 340): caja(im, 40, y, 600, y + 5, "#8f7bd0", 2)
    caja(im, 312, 125, 317, 340, "#8f7bd0", 2); caja(im, 60, 52, 330, 84, "#f7f1ff", 12); caja(im, 60, 160, 210, 190, NARANJA, 12)
    caja(im, 350, 160, 560, 190, "#cdbdf5", 12); caja(im, 60, 270, 260, 300, "#cdbdf5", 12); caja(im, 350, 270, 480, 300, "#8d6fe0", 12); caja(im, 60, 376, 420, 404, "#f7f1ff", 12)
    r3 = guarda("claqueta", im)
    k = (((X + Y * 0.8) / 92).astype(int) % 2)[..., None]; r4 = guarda("rayas", c("#fff8ef") * k + c("#1c1236") * (1 - k))
    # carta de navegación: la ruta punteada hasta la marca
    im = np.ones((H, W, 3)) * c("#fff4df")
    for q in range(80, 640, 110): caja(im, q, 0, q + 3, 460, "#ecd9c0", 1)
    for q in range(60, 460, 110): caja(im, 0, q, 640, q + 3, "#ecd9c0", 1)
    for t in np.linspace(0, 1, 17): x, y = 70 + 470 * t, 370 - 250 * t + 80 * math.sin(t * 6.2); caja(im, x - 13, y - 13, x + 13, y + 13, MORADO, 13)
    for t in np.linspace(-1, 1, 40):
        for z in (1, -1): caja(im, 560 + t * 42 - 11, 105 + z * t * 42 - 11, 560 + t * 42 + 11, 105 + z * t * 42 + 11, NARANJA, 11)
    r5 = guarda("ruta", im)
    # teléfono: publicación con su corazón
    im = np.ones((H, W, 3)) * c("#fff8ef"); caja(im, 40, 40, 600, 300, "#8d6fe0", 30); caja(im, 40, 330, 420, 362, MORADO, 16); caja(im, 40, 384, 300, 412, "#cdbdf5", 14)
    u, v = (X - 320) / 95, -(Y - 165) / 95; im[(u * u + v * v - 1) ** 3 - u * u * v ** 3 < 0] = c("#ffffff")
    r6 = guarda("publicacion", im)
    return dict(resultados=r1, embudo=r2, claqueta=r3, rayas=r4, ruta=r5, publicacion=r6)

def audifonos(d, arco, copa, grande=1.0):
    """Diadema con sus dos copas, a la medida de la cabeza."""
    c = d.c; m, k = material("arco", arco, .3, capa=.5), material("copa", copa, .3, capa=.6)
    d.cordon("diadema", [c.punto(0.742, v, 0.045) for v in np.linspace(1.62, 2 * math.pi - 1.62, 40)], 0.030 * grande, m, punta=False)
    for l in (1, -1):
        p, n = c.punto(0.742, l * 1.60, -0.01), c.normal(0.742, l * 1.60)
        torno(d, "copa", [(z * grande, q * grande) for z, q in ((0, .03), (0, .125), (.03, .140), (.075, .135), (.095, .105), (.10, .02))], k, p, n)
    return m

# ------------------------------------------------------------------ personajes
def community(r):
    """Community manager: el megáfono de la marca y el teléfono siempre a mano."""
    d = Delfin("community", "#f07818", corbata=MORADO, giro=0.42, inclina=0.03, boton="#fff1df")
    d.brazo([(-0.40, 0.0, 1.50), (-0.70, -0.14, 1.24), (-0.62, -0.50, 1.12), (-0.36, -0.66, 1.16)], plano=(0, 0.2, 1))
    tabla(d, "telefono", 0.27, 0.50, 0.035, material("tel", "#170d38", .25, capa=.6), (-0.30, -0.76, 1.36), (-0.12, -1, 0.30), radio=0.045, pantalla=material_imagen("pub", r["publicacion"], .55, recorta=(0.30, 0.70)), margen=0.02)
    d.brazo([(0.40, 0.0, 1.52), (0.74, -0.14, 1.38), (0.86, -0.40, 1.66), (0.78, -0.56, 1.92)], plano=(0.8, 0.3, 0.2))
    blanco, nar, mor = material("mb", "#ffffff", .3, capa=.5), material("mn", NARANJA, .3, capa=.5), material("mm", MORADO, .3, capa=.5)
    eje = uni((0.62, -0.72, 0.30)); p = np.array([0.80, -0.66, 1.93])
    torno(d, "bocina", [(-.02, .095), (.10, .11), (.26, .16), (.40, .245), (.46, .30), (.475, .305), (.46, .285), (.38, .215), (.24, .13), (.05, .08)], blanco, p, eje)
    torno(d, "aro", [(.440, .296), (.452, .322), (.490, .326), (.498, .305), (.470, .290)], nar, p, eje)
    torno(d, "cuerpo_m", [(-.26, .02), (-.26, .085), (-.24, .10), (-.03, .105), (.0, .10)], mor, p, eje)
    torno(d, "boquilla", [(-.36, .055), (-.35, .062), (-.26, .045)], nar, p, eje)
    return d

def lado(m, *ps):
    """Los mismos puntos, o en espejo con m = -1 (la pantalla nunca se voltea)."""
    return [(x * m, y, z) for x, y, z in ps]

def trafficker(r, m=1):
    """Trafficker digital: los resultados, en la tableta."""
    d = Delfin("trafficker", MORADO, corbata=NARANJA, giro=-0.46 * m, inclina=0.04)
    d.brazo(lado(m, (0.40, 0.0, 1.50), (0.68, -0.20, 1.24), (0.56, -0.60, 1.14), (0.34, -0.74, 1.12)), plano=(0, 0.2, 1))
    d.brazo(lado(m, (-0.40, 0.0, 1.52), (-0.76, -0.12, 1.30), (-0.80, -0.44, 1.46), (-0.58, -0.70, 1.62)), plano=(0.1 * m, 1, 0.4))
    tabla(d, "tableta", 0.80, 0.60, 0.035, material("borde", "#170d38", .25, capa=.6), (0.12 * m, -0.86, 1.36), (-0.10 * m, -1, 0.26), radio=0.05, pantalla=material_imagen("res", r["resultados"], .55), margen=0.035)
    return d

def crm(r, m=1):
    """Chatbots y CRM: atiende con diadema, el embudo en el portátil."""
    d = Delfin("crm", "#2b1c66", corbata=NARANJA, giro=0.44 * m, inclina=-0.03)
    d.brazo(lado(m, (0.40, 0.0, 1.50), (0.70, -0.16, 1.26), (0.60, -0.52, 1.12), (0.36, -0.72, 1.06)), plano=(0, 0.2, 1))
    d.brazo(lado(m, (-0.40, 0.0, 1.50), (-0.72, -0.12, 1.28), (-0.84, -0.42, 1.44), (-0.80, -0.60, 1.72)), plano=(m, 0.2, 0.1))
    al = material("alu", "#efe8fb", .28, metal=.35, capa=.4)
    tabla(d, "base", 0.86, 0.56, 0.030, al, (0.08 * m, -0.82, 1.02), (0, -0.10, 1), y=(0, 1, 0.1), radio=0.05)
    tabla(d, "tapa", 0.86, 0.58, 0.026, al, (0.08 * m, -0.60, 1.33), (0, -1, 0.22), radio=0.05, pantalla=material_imagen("emb", r["embudo"], .6), margen=0.035)
    c = d.c; neg = audifonos(d, "#f7f2ff", NARANJA)
    a = c.punto(0.742, 1.45 * m, 0.07); b = c.punto(0.90, 0.95 * m, 0.12)
    mic = [a * (1 - k) + b * k + c.normal(0.82, 1.2 * m) * 0.10 * math.sin(k * math.pi) for k in np.linspace(0, 1, 16)]
    d.cordon("brazo_mic", mic, 0.011, neg, punta=False); torno(d, "mic", [(-.035, .006), (-.03, .026), (0, .034), (.03, .026), (.035, .006)], d.m_oscuro, b, mic[-1] - mic[-3])
    return d

def capitan(r):
    """Asesorías: el capitán, con gorra y catalejo."""
    d = Delfin("capitan", "#fbf7f2", corbata=NOCHE, solapa="#efe6f7", boton="#e9a23b", camisa="#ffffff", giro=0.34, inclina=-0.05)
    oro = material("oro", "#e8a33c", .22, metal=1.0); cuero = material("cuero", "#4a2a86", .5); lente = material("lente", "#bfe4ff", .05, capa=1.0, emite="#9fd0ff", fuerza=.4)
    d.brazo([(0.40, 0.0, 1.52), (0.74, -0.14, 1.34), (0.92, -0.44, 1.50), (0.90, -0.66, 1.72)], plano=(1, 0.2, 0.2))
    d.brazo([(-0.40, 0.0, 1.50), (-0.70, -0.06, 1.24), (-0.60, -0.36, 1.08), (-0.38, -0.50, 1.04)], plano=(0, -0.3, 1))
    eje = uni((0.55, -0.70, 0.46)); p = np.array([0.90, -0.76, 1.74])
    torno(d, "t1", [(-.42, .01), (-.42, .070), (-.40, .078), (-.12, .078), (-.11, .07)], cuero, p, eje); torno(d, "t2", [(-.13, .088), (-.12, .095), (.16, .095), (.17, .088)], cuero, p, eje)
    torno(d, "t3", [(.15, .105), (.16, .114), (.46, .114), (.47, .105)], cuero, p, eje)
    for z, q in ((-.44, .084), (-.14, .100), (.14, .118), (.43, .122)):
        torno(d, "aro", [(z, q - .02), (z, q), (z + .012, q + .006), (z + .045, q + .006), (z + .055, q), (z + .055, q - .02)], oro, p, eje)
    torno(d, "lente", [(.478, .001), (.482, .085), (.486, .001)], lente, p, eje)
    # gorra: aro, plato y visera sobre la frente
    c = d.c; q, t, x, n = c.marco(0.775); arriba = uni(-n * 0.94 - t * 0.10); adelante = uni(np.cross(x, arriba)); adelante = adelante if np.dot(adelante, t) > 0 else -adelante
    b = q - n * 0.385 - t * 0.02
    blanco, noche = material("gb", "#ffffff", .6, tela=True), material("gn", NOCHE, .45)
    torno(d, "aro_g", [(-.02, .325), (.0, .345), (.09, .352), (.105, .34)], noche, b, arriba); torno(d, "cinta", [(.075, .352), (.080, .360), (.100, .360), (.105, .352)], oro, b, arriba)
    torno(d, "plato", [(.095, .335), (.13, .39), (.185, .455), (.215, .465), (.245, .44), (.265, .30), (.272, .02)], blanco, b, arriba)
    an = []
    for k in np.linspace(-1.05, 1.05, 30):
        di = adelante * math.cos(k) + x * math.sin(k); l = 0.20 * math.cos(k * 1.42) ** .6 if abs(k) < 1.05 else 0.0
        an.append([b + di * 0.338 + arriba * 0.012, b + di * (0.345 + l * .5) - arriba * 0.022, b + di * (0.345 + l) - arriba * 0.075])
    d.o("visera", tubo(an, abierto=True), material("vis", "#120a2b", .15, capa=1.0), grosor=0.016, subdividir=1)
    e = b + adelante * 0.372 + arriba * 0.115; torno(d, "escudo", [(0, .001), (0, .062), (.014, .066), (.022, .05), (.026, .001)], oro, e, adelante)
    return d

def planner(r):
    """Planner estratégico: gafas y la carta de navegación abierta."""
    d = Delfin("planner", "#7a5fd6", corbata="#ffb067", giro=-0.44, inclina=0.03, lomo="#695c9f")
    d.brazo([(0.40, 0.0, 1.50), (0.70, -0.18, 1.24), (0.58, -0.56, 1.12), (0.34, -0.72, 1.08)], plano=(0, 0.2, 1))
    d.brazo([(-0.40, 0.0, 1.50), (-0.70, -0.18, 1.24), (-0.58, -0.56, 1.12), (-0.34, -0.72, 1.08)], plano=(0, 0.2, 1))
    tapa, hoja = material("tapa", NARANJA, .5), material("hoja", "#fffaf0", .8)
    for l in (1, -1):
        z = uni((l * -0.20, -0.42, 1)); z2 = -z
        tabla(d, "tapa", 0.42, 0.56, 0.022, tapa, (l * 0.205, -0.80, 1.19), (l * -0.24, -0.62, 0.8), y=(0, 0.8, 0.62), radio=0.02)
        tabla(d, "hojas", 0.39, 0.52, 0.045, hoja, (l * 0.198, -0.815, 1.218), (l * -0.24, -0.62, 0.8), y=(0, 0.8, 0.62), radio=0.015, pantalla=material_imagen("ruta%d" % l, r["ruta"], .25, recorta=(0.5, 1.0) if l > 0 else (0.0, 0.5)), margen=0.012)
    c = d.c; aro = material("gafas", "#20123f", .2, capa=.8)
    for l in (1, -1):
        p, n, fr, ar, la = d.ojo(l); q = p + fr * 0.075
        if l * c.giro <= 0: d.cordon("aro", [q + (la * math.cos(a) + ar * math.sin(a)) * 0.165 for a in np.linspace(0, 2 * math.pi, 48)], 0.017, aro, punta=False)
        if l * c.giro <= 0: d.cordon("patilla", [q + n * 0.10 * (1 - k) + (c.punto(0.735, l * 1.85, 0.03) - q) * k + n * 0.03 for k in np.linspace(0, 1, 8)], 0.013, aro, punta=False)
    return d

def editor(r):
    """Editor de video: audífonos puestos y claqueta en mano."""
    d = Delfin("editor", "#b7a4ee", corbata=NOCHE, solapa="#8f78d8", giro=0.44, inclina=0.03)
    audifonos(d, "#1d1145", "#ff8a35", 1.16)
    d.brazo([(-0.40, 0.0, 1.50), (-0.70, -0.14, 1.24), (-0.60, -0.50, 1.10), (-0.32, -0.70, 1.08)], plano=(0, 0.2, 1))
    d.brazo([(0.40, 0.0, 1.52), (0.74, -0.14, 1.34), (0.74, -0.50, 1.46), (0.50, -0.70, 1.62)], plano=(-0.1, 1, 0.4))
    neg = material("pizarra", "#1c1236", .4); z = uni((-0.10, -1, 0.22)); y = np.array((0.10, 0.2, 1.0))
    tabla(d, "pizarra", 0.80, 0.52, 0.035, neg, (0.02, -0.84, 1.27), z, y=y, radio=0.03, pantalla=material_imagen("claq", r["claqueta"], .22), margen=0.012)
    tabla(d, "regla", 0.80, 0.095, 0.040, neg, (0.055, -0.80, 1.575), z, y=y, radio=0.012, pantalla=material_imagen("ray", r["rayas"], .25), margen=0.004)
    tabla(d, "brazo_claq", 0.80, 0.095, 0.040, neg, (0.105, -0.77, 1.765), z, y=(0.42, 0.2, 1.0), radio=0.012, pantalla=material_imagen("ray2", r["rayas"], .25), margen=0.004)
    return d

def ia(r):
    """Inteligencia artificial: la esfera de datos flota sobre su aleta."""
    d = Delfin("ia", "#3a1f8f", corbata="#ff9a4d", solapa="#5d3fc4", boton="#ffb067", giro=0.42, inclina=-0.02)
    d.brazo([(-0.40, 0.0, 1.50), (-0.70, -0.06, 1.24), (-0.60, -0.36, 1.08), (-0.38, -0.50, 1.04)], plano=(0, -0.3, 1))
    d.brazo([(0.40, 0.0, 1.52), (0.76, -0.16, 1.28), (0.86, -0.46, 1.34), (0.74, -0.72, 1.44)], plano=(0.2, -0.2, 1))
    o = np.array([0.80, -0.74, 1.80]); nucleo = material("nucleo", "#ffb070", .2, emite="#ff7a1f", fuerza=1.15); hilo = material("hilo", "#d9c8ff", .2, emite="#a583ff", fuerza=1.3)
    # malla de triángulos con un nodo en cada esquina, y el núcleo encendido
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.235); bm.verts.ensure_lookup_table()
    vs = [np.array(v.co) for v in bm.verts]; ar = [(e.verts[0].index, e.verts[1].index) for e in bm.edges]; bm.free()
    for i, j in ar: d.cordon("hilo", [o + vs[i], o + vs[j]], 0.0052, hilo, punta=False)
    for q in vs: torno(d, "nodo", [(-.013, .001), (-.008, .012), (.008, .012), (.013, .001)], nucleo, o + q, q, seg=10)
    torno(d, "nucleo", [(-.115 * math.cos(k), max(.001, .115 * math.sin(k))) for k in np.linspace(0, math.pi, 16)], nucleo, o, (0, 0, 1), seg=32)
    for g, q in ((0.5, .335), (-0.75, .385)):
        e = uni((math.sin(g), -0.35, math.cos(g))); a = uni(np.cross(e, [1, 0, 0.2])); b = np.cross(e, a)
        d.cordon("orbita", [o + (a * math.cos(k) + b * math.sin(k)) * q for k in np.linspace(0, 2 * math.pi, 60)], 0.0075, nucleo if g > 0 else hilo, punta=False)
    return d

PERSONAJES = {"capitan": (capitan, 20), "trafficker": (trafficker, -18), "community": (community, 18), "editor": (editor, 18), "planner": (planner, -17), "crm": (crm, 18), "ia": (ia, 18),
    # En espejo, para los banners del Inicio: cada uno mira hacia su texto.
    "trafficker-der": (lambda r: trafficker(r, -1), 18), "crm-izq": (lambda r: crm(r, -1), -18)}

# ------------------------------------------------------------------ luz y cámara
def escena():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    e = bpy.context.scene; e.render.engine = "CYCLES"; cy = e.cycles
    cy.samples = MUESTRAS; cy.use_denoising = True; cy.max_bounces = 5; cy.use_adaptive_sampling = True
    try: cy.denoiser = "OPENIMAGEDENOISE"
    except Exception: pass
    e.render.film_transparent = True; e.render.image_settings.file_format = "PNG"; e.render.image_settings.color_mode = "RGBA"
    e.render.resolution_y = ALTO; e.render.resolution_x = int(ALTO * 1.0); e.render.threads_mode = "FIXED"; e.render.threads = max(1, (os.cpu_count() or 4) - 2)
    vistas = [i.identifier for i in e.view_settings.bl_rna.properties["view_transform"].enum_items]
    try: e.view_settings.view_transform = "Khronos PBR Neutral"
    except Exception: e.view_settings.view_transform = "Standard"
    w = bpy.data.worlds.new("w"); e.world = w; w.use_nodes = True
    f = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); f.inputs[0].default_value = lin("#a99ae6"); f.inputs[1].default_value = 0.55
    def area(nom, de, a, tam, fuerza, col):
        l = bpy.data.lights.new(nom, "AREA"); l.energy = fuerza; l.size = tam; l.color = lin(col)[:3]; o = bpy.data.objects.new(nom, l); bpy.context.collection.objects.link(o)
        o.location = de; o.rotation_euler = (Vector(a) - Vector(de)).to_track_quat("-Z", "Y").to_euler()
    area("sol", (3.2, -3.6, 4.4), (0, 0, 1.6), 2.2, 330, "#ffd9ae"); area("relleno", (-3.8, -3.4, 2.2), (0, 0, 1.5), 3.2, 120, "#b9a6ff")
    area("borde_d", (2.6, 3.0, 3.2), (0, 0, 1.8), 1.4, 420, "#ff9348"); area("borde_i", (-2.8, 2.6, 2.8), (0, 0, 1.8), 1.4, 300, "#c08bff")
    cam = bpy.data.cameras.new("c"); cam.lens = 95; cam.sensor_fit = "VERTICAL"; cam.sensor_height = 36; o = bpy.data.objects.new("c", cam); bpy.context.collection.objects.link(o); e.camera = o
    de, a = Vector((0.12, -9.2, 2.02)), Vector((0.12, 0, 1.49)); o.location = de; o.rotation_euler = (a - de).to_track_quat("-Z", "Y").to_euler()
    return e

os.makedirs(SALIDA, exist_ok=True)
for nombre in ([p for p in PERSONAJES if "-" not in p] if QUIENES == "todos" else QUIENES.split(",")):
    e = escena(); hace, gira = PERSONAJES[nombre]; d = hace(dibujos()); d.raiz.rotation_euler = (0, 0, math.radians(gira))
    e.render.filepath = os.path.join(SALIDA, nombre + ".png"); bpy.ops.render.render(write_still=True); print("LISTO", nombre)
