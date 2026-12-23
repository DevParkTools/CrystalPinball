import bpy, bmesh, math, random, sys, base64, json, io, os, struct
from mathutils import Vector, Matrix, Euler

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[1:] or ['mesh', 'matcap', 'table', 'cave', 'title']
random.seed(11)

def reset(samples=48, w=256, h=256, transparent=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    sc.view_settings.view_transform = 'Standard'
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True
    return sc

def world(col, strength=1.0):
    bg = bpy.context.scene.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (*col, 1); bg.inputs[1].default_value = strength

def mat(name, base, metal=0.0, rough=0.3, emit=None, estr=0.0, trans=0.0, ior=1.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*base, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    b.inputs['Transmission Weight'].default_value = trans
    b.inputs['IOR'].default_value = ior
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = estr
    return m

def obj(name, bm, material=None, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, smooth=False):
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot
    if material: me.materials.append(material)
    if bevel:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 1; md.limit_method = 'ANGLE'
    for p in me.polygons: p.use_smooth = smooth
    return o

def prism(r, h, sides, tip=0.0, base_tip=0.0, rtop=None):
    bm = bmesh.new()
    rtop = r if rtop is None else rtop
    lo = [bm.verts.new((math.cos(i / sides * math.tau) * r, math.sin(i / sides * math.tau) * r, 0)) for i in range(sides)]
    hi = [bm.verts.new((math.cos(i / sides * math.tau) * rtop, math.sin(i / sides * math.tau) * rtop, h)) for i in range(sides)]
    for i in range(sides):
        j = (i + 1) % sides
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    if tip:
        t = bm.verts.new((0, 0, h + tip))
        for i in range(sides): bm.faces.new((hi[i], hi[(i + 1) % sides], t))
    else:
        bm.faces.new(hi)
    if base_tip:
        t = bm.verts.new((0, 0, -base_tip))
        for i in range(sides): bm.faces.new((lo[(i + 1) % sides], lo[i], t))
    else:
        bm.faces.new(list(reversed(lo)))
    return bm

def torus(R, r, n=32, m=8, z=0.0):
    bm = bmesh.new()
    vs = [[bm.verts.new(((R + r * math.cos(j / m * math.tau)) * math.cos(i / n * math.tau), (R + r * math.cos(j / m * math.tau)) * math.sin(i / n * math.tau), z + r * math.sin(j / m * math.tau))) for j in range(m)] for i in range(n)]
    for i in range(n):
        for j in range(m):
            bm.faces.new((vs[i][j], vs[(i + 1) % n][j], vs[(i + 1) % n][(j + 1) % m], vs[i][(j + 1) % m]))
    return bm

def ico(r, sub=1, jitter=0.0, scale=(1, 1, 1)):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in bm.verts:
        k = 1 + random.uniform(-jitter, jitter)
        v.co = Vector((v.co.x * scale[0] * k, v.co.y * scale[1] * k, v.co.z * scale[2] * k))
    return bm

def outline_poly(pts, z0, z1, inset_top=0.0):
    bm = bmesh.new()
    cx = sum(p[0] for p in pts) / len(pts); cy = sum(p[1] for p in pts) / len(pts)
    lo = [bm.verts.new((x, y, z0)) for x, y in pts]
    hi = [bm.verts.new((x + (cx - x) * inset_top * 0.2, y + (cy - y) * inset_top, z1)) for x, y in pts]
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    bm.faces.new(hi); bm.faces.new(list(reversed(lo)))
    return bm

def capsule(length, r0, r1, n=10):
    pts = []
    for i in range(n + 1):
        a = -math.pi / 2 + i / n * math.pi
        pts.append((length + math.cos(a) * r1, math.sin(a) * r1))
    for i in range(n + 1):
        a = math.pi / 2 + i / n * math.pi
        pts.append((math.cos(a) * r0, math.sin(a) * r0))
    return pts

PARTS = {'metal': 0, 'gem': 1, 'dark': 2, 'glow': 3}
MESHES = {}

def export(name, objs):
    dg = bpy.context.evaluated_depsgraph_get()
    pos = bytearray(); nor = bytearray(); part = bytearray()
    for o in objs:
        ev = o.evaluated_get(dg); me = ev.to_mesh()
        me.calc_loop_triangles()
        mw = o.matrix_world; nm = mw.to_3x3().inverted().transposed()
        pid = PARTS[me.materials[0].name.split('.')[0]]
        cn = me.corner_normals
        for t in me.loop_triangles:
            for li in t.loops:
                v = mw @ me.vertices[me.loops[li].vertex_index].co
                n = (nm @ Vector(cn[li].vector)).normalized()
                for c in (v.x, v.z, -v.y): pos += struct.pack('<h', max(-32767, min(32767, round(c * 4096))))
                for c in (n.x, n.z, -n.y): nor += struct.pack('b', round(c * 127))
                part.append(pid)
        ev.to_mesh_clear()
    MESHES[name] = [base64.b64encode(bytes(b)).decode() for b in (pos, nor, part)]
    print(name, len(part) // 3, 'tris')

def parts_mats():
    return dict(metal=mat('metal', (0.6, 0.62, 0.75), 1, 0.25), gem=mat('gem', (0.6, 0.8, 1), 0, 0.05), dark=mat('dark', (0.02, 0.02, 0.04), 0, 0.5), glow=mat('glow', (1, 1, 1), 0, 0.5))

def build_meshes():
    reset(); M = parts_mats()
    base = [obj('a', prism(1.12, 0.14, 12, rtop=1.02), M['dark'], bevel=0.03),
            obj('b', torus(1.04, 0.085, 28, 6, 0.16), M['metal'], smooth=True),
            obj('c', torus(0.82, 0.035, 28, 4, 0.17), M['glow'], smooth=True),
            obj('d', prism(0.72, 0.16, 8, rtop=0.56), M['metal'], loc=(0, 0, 0.14), bevel=0.03)]
    for i in range(6):
        a = i / 6 * math.tau
        base.append(obj('p', prism(0.12, 0.26, 4, tip=0.16), M['metal'], loc=(math.cos(a) * 1.04, math.sin(a) * 1.04, 0.14), rot=(0, 0, a), bevel=0.015))
        base.append(obj('q', prism(0.055, 0.04, 6, tip=0.07), M['gem'], loc=(math.cos(a) * 1.04, math.sin(a) * 1.04, 0.56)))
    export('bumperBase', base)
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    gem = [obj('g', prism(0.4, 0.62, 6, tip=0.42, base_tip=0.16, rtop=0.46), M['gem'], loc=(0, 0, 0.42), bevel=0.035),
           obj('h', torus(0.5, 0.04, 6, 4, 0), M['metal'], loc=(0, 0, 0.62))]
    for i in range(6):
        a = i / 6 * math.tau + 0.4
        h = 0.28 + 0.2 * (i % 2)
        gem.append(obj('s', prism(0.13, h, 5, tip=0.2, rtop=0.15), M['gem'], loc=(math.cos(a) * 0.46, math.sin(a) * 0.46, 0.3), rot=(-math.sin(a) * 0.5, math.cos(a) * 0.5, 0), bevel=0.012))
    export('bumperGem', gem)

    reset(); M = parts_mats()
    flip = [obj('a', outline_poly(capsule(2.1, 0.32, 0.2), 0.0, 0.16), M['dark'], bevel=0.04),
            obj('b', outline_poly(capsule(2.1, 0.285, 0.17), 0.15, 0.4, 0.14), M['metal'], bevel=0.05),
            obj('c', outline_poly([(0.45, -0.1), (1.9, -0.055), (2.08, 0), (1.9, 0.055), (0.45, 0.1), (0.36, 0)], 0.38, 0.47, 0.3), M['gem'], bevel=0.02),
            obj('d', torus(0.19, 0.045, 18, 6, 0.42), M['metal'], smooth=True),
            obj('e', prism(0.14, 0.06, 8, tip=0.1), M['gem'], loc=(0, 0, 0.4)),
            obj('f', outline_poly(capsule(2.1, 0.335, 0.215), 0.17, 0.215), M['glow'])]
    export('flipper', flip)

    reset(); M = parts_mats()
    brick = [obj('a', prism(0.38, 0.14, 6, rtop=0.34), M['metal'], bevel=0.025),
             obj('b', prism(0.31, 0.2, 6, tip=0.2, rtop=0.24), M['gem'], loc=(0, 0, 0.13), bevel=0.03)]
    for i in range(3):
        a = i / 3 * math.tau + 0.5
        brick.append(obj('s', prism(0.07, 0.18, 4, tip=0.12), M['gem'], loc=(math.cos(a) * 0.22, math.sin(a) * 0.22, 0.12), rot=(-math.sin(a) * 0.45, math.cos(a) * 0.45, 0)))
    export('brick', brick)

    reset(); M = parts_mats()
    tg = [obj('a', prism(0.27, 0.09, 10, rtop=0.22), M['metal'], loc=(0, 0, -0.45), bevel=0.02),
          obj('b', torus(0.19, 0.03, 16, 5, -0.33), M['glow']),
          obj('c', prism(0.22, 0.24, 6, tip=0.34, base_tip=0.22), M['gem'], loc=(0, 0, -0.08), bevel=0.025)]
    export('target', tg)

    reset(); M = parts_mats()
    boss = [obj('a', ico(1.0, 2, 0.09, (1.08, 0.92, 0.92)), M['gem']),
            obj('b', torus(1.02, 0.1, 20, 6, -0.55), M['metal'], smooth=True),
            obj('c', prism(0.62, 0.3, 8, rtop=0.8), M['metal'], loc=(0, 0, -1.0), bevel=0.05),
            obj('d', outline_poly([(-0.75, -0.98), (0.75, -0.98), (0.55, -0.72), (-0.55, -0.72)], 0.18, 0.46, 0.1), M['dark'], bevel=0.04)]
    for s in (-1, 1):
        boss.append(obj('h', prism(0.22, 0.55, 5, tip=0.5, rtop=0.14), M['metal'], loc=(0.72 * s, 0.05, 0.5), rot=(0.15, 0.62 * s, 0), bevel=0.02))
        boss.append(obj('e', ico(0.14, 1, 0, (1.5, 0.6, 0.6)), M['glow'], loc=(0.33 * s, -0.97, 0.33), rot=(0, -0.3 * s, 0)))
        boss.append(obj('k', prism(0.2, 0.34, 5, tip=0.3), M['gem'], loc=(0.95 * s, 0.1, -0.5), rot=(0, 1.2 * s, 0), bevel=0.02))
    export('boss', boss)

    reset(); M = parts_mats()
    cl = [obj('m', prism(0.34, 1.1, 6, tip=0.55, base_tip=0.5, rtop=0.4), M['gem'], loc=(0, 0, -0.5), bevel=0.035)]
    for i in range(5):
        a = i / 5 * math.tau
        h = random.uniform(0.4, 0.85)
        cl.append(obj('s', prism(0.19, h, 6, tip=0.3, base_tip=0.2, rtop=0.22), M['gem'], loc=(math.cos(a) * 0.45, math.sin(a) * 0.45, -0.55), rot=(-math.sin(a) * 0.6, math.cos(a) * 0.6, 0), bevel=0.02))
    export('cluster', cl)

    reset(); M = parts_mats()
    def profile_bar(name, prof, material):
        bm = bmesh.new()
        a = [bm.verts.new((-0.5, y, z)) for y, z in prof]
        b = [bm.verts.new((0.5, y, z)) for y, z in prof]
        n = len(prof)
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((a[i], b[i], b[j], a[j]))
        bm.faces.new(a); bm.faces.new(list(reversed(b)))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return obj(name, bm, material)
    rail = [profile_bar('a', [(-0.13, -0.3), (0.13, -0.3), (0.13, -0.2), (0.075, -0.15), (-0.075, -0.15), (-0.13, -0.2)], M['metal']),
            profile_bar('b', [(-0.045, -0.15), (0.045, -0.15), (0.045, 0.18), (-0.045, 0.18)], M['gem']),
            profile_bar('c', [(-0.085, 0.18), (0.085, 0.18), (0.105, 0.24), (0.06, 0.3), (-0.06, 0.3), (-0.105, 0.24)], M['metal'])]
    export('rail', rail)
    post = [obj('a', prism(0.17, 0.5, 8, rtop=0.13), M['metal'], bevel=0.025),
            obj('b', torus(0.14, 0.035, 12, 5, 0.52), M['metal']),
            obj('c', prism(0.1, 0.12, 6, tip=0.18), M['gem'], loc=(0, 0, 0.52))]
    export('post', post)
    json.dump(MESHES, open(f'{OUT}/mesh.json', 'w'))

def camera(loc, rot, ortho=None, lens=50):
    cam = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', cam)
    bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o
    o.location = loc; o.rotation_euler = rot
    if ortho: cam.type = 'ORTHO'; cam.ortho_scale = ortho
    else: cam.lens = lens
    return o

def light(kind, loc, color, power, size=1.0, rot=(0, 0, 0)):
    l = bpy.data.lights.new('l', kind); l.color = color; l.energy = power
    if kind == 'AREA': l.size = size
    if kind == 'POINT': l.shadow_soft_size = size
    o = bpy.data.objects.new('l', l); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    return o

def render(name):
    bpy.context.scene.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)

def build_matcaps():
    for name, m, studio in (('mcMetal', dict(base=(0.72, 0.73, 0.82), metal=1, rough=0.22), 1.0), ('mcGem', dict(base=(0.75, 0.75, 0.75), metal=0.6, rough=0.08), 1.25)):
        reset(64, 192, 192)
        world((0.03, 0.025, 0.07) if name == "mcGem" else (0.22, 0.2, 0.42), 1)
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1)
        obj('s', bm, mat('m', **m), smooth=True)
        camera((0, -5, 0), (math.pi / 2, 0, 0), ortho=2.0)
        light('AREA', (-2.5, -2.5, 2.8), (1, 0.98, 0.95), 170 * studio, 1.6, (math.radians(48), 0, math.radians(-45)))
        light('AREA', (3.2, -0.8, 0.4), (0.45, 0.75, 1), 120 * studio, 1.0, (math.radians(84), 0, math.radians(76)))
        light('AREA', (-0.4, -1.6, -3.0), (0.95, 0.55, 1), 80 * studio, 2.2, (math.radians(152), 0, 0))
        light('AREA', (1.2, -3.5, 1.4), (1, 1, 1), 30 * studio, 0.35, (math.radians(68), 0, math.radians(19)))
        render(name)

def build_table():
    reset(56, 640, 1152)
    world((0.015, 0.012, 0.04), 1)
    stone = mat('stone', (0.012, 0.016, 0.05), 0.5, 0.28)
    tile_a = mat('ta', (0.02, 0.028, 0.085), 0.65, 0.22)
    tile_b = mat('tb', (0.035, 0.022, 0.09), 0.65, 0.2)
    gold = mat('gold', (0.55, 0.38, 0.16), 1, 0.28)
    steel = mat('steel', (0.2, 0.25, 0.45), 1, 0.3)
    cy = mat('cy', (0.02, 0.2, 0.3), 0, 0.3, (0.1, 0.75, 1), 1.5)
    mg = mat('mg', (0.25, 0.02, 0.2), 0, 0.3, (1, 0.15, 0.75), 1.3)
    vi = mat('vi', (0.1, 0.05, 0.3), 0, 0.3, (0.45, 0.25, 1), 1.1)
    gems = [mat(f'g{i}', c, 0.7, 0.08) for i, c in enumerate([(0.05, 0.25, 0.45), (0.25, 0.08, 0.45), (0.4, 0.05, 0.3), (0.05, 0.35, 0.35)])]
    obj('floor', outline_poly([(-6, -10), (6, -10), (6, 10), (-6, 10)], -0.4, -0.1), stone)
    r = 0.56
    for row in range(-22, 23):
        for col in range(-12, 13):
            x = col * r * 1.5; y = (row + (col % 2) * 0.5) * r * math.sqrt(3)
            if abs(x) > 5.6 or abs(y) > 9.6: continue
            obj('t', prism(r * 0.93, 0.06 + random.random() * 0.035, 6, rtop=r * 0.84), tile_a if random.random() < 0.7 else tile_b, loc=(x, y, -0.1), rot=(random.uniform(-0.02, 0.02), random.uniform(-0.02, 0.02), 0), bevel=0.018)
    def ring(cx, cyy, R, th, material, z=0.02, n=96):
        obj('r', torus(R, th, n, 6, 0), material, loc=(cx, cyy, z), smooth=True)
    def bar(x0, y0, x1, y1, w, material, z=0.02):
        dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy)
        obj('b', outline_poly([(-L / 2, -w), (L / 2, -w), (L / 2, w), (-L / 2, w)], -w, w), material, loc=((x0 + x1) / 2, (y0 + y1) / 2, z), rot=(0, 0, math.atan2(dy, dx)), bevel=w * 0.5)
    C = (0, 2.6)
    obj('disc', prism(3.15, 0.05, 48), mat('disc', (0.01, 0.012, 0.04), 0.8, 0.18), loc=(C[0], C[1], -0.02))
    ring(*C, 3.25, 0.075, gold); ring(*C, 3.05, 0.025, cy); ring(*C, 2.35, 0.035, gold); ring(*C, 1.15, 0.055, gold); ring(*C, 0.98, 0.022, mg)
    for i in range(16):
        a = i / 16 * math.tau
        L = 2.28 if i % 2 == 0 else 1.75
        tip = (C[0] + math.cos(a) * L, C[1] + math.sin(a) * L)
        pts = [(C[0] + math.cos(a - 0.19) * 1.2, C[1] + math.sin(a - 0.19) * 1.2), tip, (C[0] + math.cos(a + 0.19) * 1.2, C[1] + math.sin(a + 0.19) * 1.2), (C[0] + math.cos(a) * 1.02, C[1] + math.sin(a) * 1.02)]
        obj('petal', outline_poly(pts, 0.0, 0.09 if i % 2 == 0 else 0.06, 0.25), gems[i % 4], bevel=0.02)
        bar(C[0] + math.cos(a) * 2.42, C[1] + math.sin(a) * 2.42, C[0] + math.cos(a) * 2.96, C[1] + math.sin(a) * 2.96, 0.018, gold if i % 2 else vi)
    obj('heart', prism(0.62, 0.1, 8, tip=0.42, rtop=0.45), gems[1], loc=(C[0], C[1], 0), rot=(0, 0, math.pi / 8), bevel=0.02)
    for i in range(8):
        a = i / 8 * math.tau + math.pi / 8
        obj('j', prism(0.11, 0.06, 6, tip=0.14), gems[(i + 2) % 4], loc=(C[0] + math.cos(a) * 2.7, C[1] + math.sin(a) * 2.7, 0.02))
    for s in (-1, 1):
        for off, m_ in ((0.0, gold), (0.28, cy if s < 0 else mg)):
            pts = [(s * (4.6 - off), -3.6), (s * (4.6 - off), 0.5), (s * (4.1 - off), 1.7), (s * (4.55 - off), 3.4), (s * (4.55 - off), 5.4)]
            for p, q in zip(pts, pts[1:]): bar(p[0], p[1], q[0], q[1], 0.03, m_)
        bar(s * 4.9, -4.55, s * 2.6, -6.55, 0.06, gold)
        bar(s * 4.9, -4.95, s * 2.85, -6.75, 0.022, cy if s < 0 else mg)
        for k in range(3):
            yy = -1.9 + k * 0.62
            bar(s * 1.9, yy, s * 2.35, yy + 0.38, 0.045, vi); bar(s * 2.35, yy + 0.38, s * 2.8, yy, 0.045, vi)
    for k in range(4):
        yy = -4.6 + k * 0.66; w = 0.75 - k * 0.12
        bar(-w, yy, 0, yy + 0.42, 0.05, cy if k % 2 == 0 else vi, 0.03); bar(0, yy + 0.42, w, yy, 0.05, cy if k % 2 == 0 else vi, 0.03)
    ring(0, -6.9, 1.35, 0.05, gold); ring(0, -6.9, 1.12, 0.02, mg)
    obj('dj', prism(0.55, 0.05, 4, tip=0.22), gems[0], loc=(0, -6.9, 0))
    for R, th, m_ in ((4.55, 0.06, gold), (4.25, 0.022, cy), (3.9, 0.022, gold)):
        prev = None
        for i in range(41):
            a = math.pi * i / 40
            p = (math.cos(a) * R, 5.5 + math.sin(a) * R * 0.7)
            if prev and not 17 <= i <= 23: bar(prev[0], prev[1], p[0], p[1], th, m_)
            prev = p
    for i in range(70):
        x = random.choice((-1, 1)) * random.uniform(4.55, 5.0); y = random.uniform(-8.8, 6)
        if y < -4 and abs(x) < 5: continue
        obj('sh', prism(random.uniform(0.06, 0.16), random.uniform(0.08, 0.25), 6, tip=0.18), gems[random.randrange(4)], loc=(x, y, -0.04), rot=(random.uniform(-0.5, 0.5), random.uniform(-0.5, 0.5), random.random()))
    camera((0, 0, 20), (0, 0, 0), ortho=18)
    light('AREA', (-5, 4, 6), (0.55, 0.75, 1), 520, 4, (math.radians(-30), math.radians(-38), 0))
    light('AREA', (5, -3, 5), (1, 0.55, 0.9), 420, 4, (math.radians(25), math.radians(42), 0))
    light('AREA', (0, 7, 7), (1, 0.95, 0.9), 380, 6, (math.radians(-40), 0, 0))
    light('POINT', (C[0], C[1], 1.2), (0.5, 0.45, 1), 45, 0.6)
    light('POINT', (0, -6.9, 0.9), (0.3, 0.8, 1), 20, 0.5)
    render('table')

def build_cave():
    reset(56, 768, 768)
    world((0.004, 0.004, 0.012), 1)
    rock = mat('rock', (0.035, 0.035, 0.06), 0.1, 0.75)
    cols = [(0.08, 0.55, 0.9), (0.45, 0.18, 0.9), (0.9, 0.15, 0.6)]
    cm = [mat(f'c{i}', tuple(v * 0.5 for v in c), 0.3, 0.1, c, 0.5) for i, c in enumerate(cols)]
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=60, y_segments=60, size=16)
    for v in bm.verts: v.co.z = random.uniform(-0.45, 0.45) + 1.4 * math.sin(v.co.x * 0.5) * math.cos(v.co.y * 0.4)
    obj('wall', bm, rock, loc=(0, 5, 0), rot=(math.pi / 2, 0, 0))
    def cluster(cx, cz, depth, s, ci, lean):
        for i in range(random.randint(5, 8)):
            a = lean + random.uniform(-0.85, 0.85)
            h = s * random.uniform(0.7, 2.1); rr = s * random.uniform(0.13, 0.28)
            obj('k', prism(rr, h, 6, tip=rr * 2.2, rtop=rr * 0.92), cm[ci], loc=(cx + random.uniform(-0.3, 0.3) * s, depth + random.uniform(-0.4, 0.4), cz), rot=(random.uniform(-0.35, 0.35), a, 0), bevel=rr * 0.08)
        light('POINT', (cx, depth - 1.3, cz), cols[ci], 70 * s, 0.4)
    spots = [(-5.6, -4.8, 0.6), (5.4, -5.0, -0.6), (-6.2, 0.4, 1.45), (6.1, 1.2, -1.45), (-4.6, 5.3, 2.5), (4.8, 5.1, -2.5), (-1.8, -6.2, 0.2), (2.3, 6.3, 3.0), (0.6, -5.8, -0.3)]
    for k, (x, z, lean) in enumerate(spots): cluster(x, z, 2.2 + random.random() * 1.6, 1.35 + random.random() * 0.7, k % 3, lean)
    for i in range(26): cluster(random.uniform(-7, 7), random.uniform(-7, 7), 4.2 + random.random(), 0.28 + random.random() * 0.25, random.randrange(3), random.uniform(-3, 3))
    camera((0, -20, 0), (math.pi / 2, 0, 0), lens=55)
    light('AREA', (0, -6, 8), (0.3, 0.35, 0.7), 260, 8, (math.radians(38), 0, 0))
    render('cave')

def build_title():
    font_path = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
    for name, lines, w, h, scale in (('titleP', ['크리스털', '핀볼'], 760, 500, 8.6), ('titleL', ['크리스털 핀볼'], 1100, 250, 13.2)):
        reset(64, w, h, True)
        world((0.12, 0.1, 0.25), 1)
        font = bpy.data.fonts.load(font_path)
        face = mat('face', (0.35, 0.8, 1), 0.85, 0.12, (0.15, 0.5, 1), 0.22)
        face2 = mat('face2', (1, 0.45, 0.85), 0.85, 0.12, (1, 0.2, 0.7), 0.22)
        side = mat('side', (0.3, 0.12, 0.75), 0.9, 0.25)
        rim = mat('rim', (1, 0.9, 1), 1, 0.15, (0.8, 0.7, 1), 0.25)
        n = len(lines)
        for i, text in enumerate(lines):
            z = (n - 1) * 1.05 - i * 2.1
            for extr, bev, offset, mats, y in ((0.34, 0.035, 0.0, (face if i == 0 else face2), 0.0), (0.22, 0.045, 0.05, side, 0.28), (0.02, 0.012, 0.022, rim, -0.3)):
                cu = bpy.data.curves.new('t', 'FONT'); cu.body = text; cu.font = font
                cu.size = 5.5; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
                cu.extrude = extr; cu.bevel_depth = bev; cu.bevel_resolution = 0; cu.offset = offset - (0.012 if mats in (face, face2) else 0)
                cu.materials.append(mats)
                o = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(o)
                o.location = (0, y + (0.02 if mats is rim else 0), z); o.rotation_euler = (math.pi / 2, 0, 0)
                if mats is rim:
                    o.location.y = 0.05
        gm = [mat('j1', (0.2, 0.9, 1), 0.6, 0.05, (0.1, 0.7, 1), 0.8), mat('j2', (1, 0.3, 0.8), 0.6, 0.05, (1, 0.15, 0.7), 0.8), mat('j3', (0.65, 0.4, 1), 0.6, 0.05, (0.5, 0.3, 1), 0.8)]
        half = scale / 2
        hz = half * h / w
        for k in range(16 if n > 1 else 14):
            s = -1 if k % 2 else 1
            x = s * random.uniform(half * 0.91, half * 0.96)
            z = random.uniform(-hz * 0.82, hz * 0.82)
            rr = random.uniform(0.07, 0.13)
            obj('j', prism(rr, rr * 1.6, 6, tip=rr * 1.8, base_tip=rr * 1.8), gm[k % 3], loc=(x, random.uniform(-0.2, 0.6), z), rot=(random.uniform(-0.5, 0.5), random.uniform(-0.8, 0.8), random.random()), bevel=rr * 0.08)
        camera((0, -20, -2.2), (math.radians(96.3), 0, 0), ortho=scale)
        light('AREA', (-4, -6, 5), (1, 1, 1), 650, 3, (math.radians(52), 0, math.radians(-32)))
        light('AREA', (6, -4, 0), (0.4, 0.8, 1), 420, 2, (math.radians(86), 0, math.radians(55)))
        light('AREA', (-5, -3, -3), (1, 0.4, 0.85), 380, 2, (math.radians(115), 0, math.radians(-58)))
        render(name)

for step in ONLY:
    {'mesh': build_meshes, 'matcap': build_matcaps, 'table': build_table, 'cave': build_cave, 'title': build_title}[step]()
    print('done', step, flush=True)
