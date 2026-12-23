"""Shared building blocks for the kill cutscenes (bpy >= 5)."""
import bpy, bmesh, math, random, os
from mathutils import Vector, Matrix, Euler, noise

ASSETS = os.environ.get('BRAINROT_ASSETS', 'assets')
SCALE = 20
SQ = .058 * SCALE          # edge length of one square
FPS = 24
V = Vector


def reset(seed=1):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(seed); noise.seed_set(seed)
    s = bpy.context.scene
    s.render.fps = FPS
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    return s


def quality(s, w=960, h=540, spp=24):
    r, c = s.render, s.cycles
    r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100
    c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .06
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transmission_bounces = 4
    c.transparent_max_bounces = 64
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 4
    r.use_motion_blur = True; r.motion_blur_shutter = .5
    r.use_persistent_data = True
    r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 96
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - High Contrast'


def _load(key, name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{ASSETS}/{key}/{name}.gltf')
    return [o for o in bpy.data.objects if o not in before]


def bake_mesh(o, scale, offset=V((0, 0, 0))):
    me = o.data.copy()
    me.transform(Matrix.Translation(offset) @ Matrix.Scale(scale, 4) @ o.matrix_world.to_3x3().to_4x4())
    return me


PIECES = {}

def load_set(board=True):
    objs = _load('chess', 'chess')
    names = dict(p='pawn_{}_01', r='rook_{}_01', n='knight_{}_01', b='bishop_{}_01', q='queen_{}', k='king_{}')
    for c, col in (('w', 'white'), ('b', 'black')):
        for t, n in names.items():
            o = bpy.data.objects['piece_' + n.format(col)]
            me = bake_mesh(o, SCALE)
            z = min(v.co.z for v in me.vertices)
            me.transform(Matrix.Translation((0, 0, -z)))
            # knights of both colours should face local +X
            if t == 'n': me.transform(Matrix.Rotation(math.radians(90 if c == 'w' else -90), 4, 'Z'))
            me.use_fake_user = True
            PIECES[c + t] = me
    bo = bpy.data.objects['board']
    top = max(v.co.z for v in bo.data.vertices)
    bm = bake_mesh(bo, SCALE, V((0, 0, -top * SCALE)))
    for o in objs: bpy.data.objects.remove(o)
    if board: return add(bm, 'Board')


def add(me, name, loc=(0, 0, 0)):
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_mode = 'XYZ'
    return o


def piece(code, loc=(0, 0, 0), rot=0):
    o = add(PIECES[code].copy(), code, loc)
    o.rotation_euler.z = rot
    for p in o.data.polygons: p.use_smooth = True
    return o


def prop(key, scale, center=True):
    objs = _load(key, key)
    ms = [o for o in objs if o.type == 'MESH' and o.data.materials]
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    out = []
    for o in ms:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
        me.transform(Matrix.Scale(scale, 4) @ o.matrix_world)
        out.append((o.name, me))
    for o in objs: bpy.data.objects.remove(o)
    if center:
        pts = [v.co for _, m in out for v in m.vertices]
        c = V([(min(p[i] for p in pts) + max(p[i] for p in pts)) / 2 for i in range(3)])
        for _, m in out: m.transform(Matrix.Translation(-c))
    res = [add(m, n) for n, m in out]
    if len(res) > 1:
        root = bpy.data.objects.new(key, None); bpy.context.scene.collection.objects.link(root)
        for o in res: o.parent = root
        return root, {o.name.split('.')[0]: o for o in res}
    return res[0]


# ---------- Materials & light ----------
def mat(name, color=(1, 1, 1), rough=.5, metal=0, emit=0, ecol=None, trans=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Transmission Weight'].default_value = trans
    if emit:
        b.inputs['Emission Color'].default_value = (*(ecol or color), 1)
        b.inputs['Emission Strength'].default_value = emit
    return m


def tex_mat(name, folder, scale=1):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale,) * 3
    nt.links.new(tc.outputs['Object'], mp.inputs[0])
    def img(f, nc):
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(f'{ASSETS}/{folder}/{f}.jpg')
        n.projection = 'BOX'; n.projection_blend = .2
        if nc: n.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(mp.outputs[0], n.inputs[0]); return n
    nt.links.new(img('Diffuse', 0).outputs[0], b.inputs['Base Color'])
    nt.links.new(img('Rough', 1).outputs[0], b.inputs['Roughness'])
    nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(img('nor_gl', 1).outputs[0], nm.inputs[1])
    nt.links.new(nm.outputs[0], b.inputs['Normal'])
    return m


def world(hdr='brown_photostudio_02', strength=.35, rot=0):
    w = bpy.data.worlds.new('W'); bpy.context.scene.world = w; w.use_nodes = True
    nt = w.node_tree; bg = nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground')
    out = nt.nodes.get('World Output') or nt.nodes.new('ShaderNodeOutputWorld')
    e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{ASSETS}/{hdr}.hdr')
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value[2] = rot
    nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], e.inputs[0])
    nt.links.new(e.outputs[0], bg.inputs[0]); nt.links.new(bg.outputs[0], out.inputs[0])
    bg.inputs[1].default_value = strength
    return bg


def area(loc, target, size, power, color=(1, 1, 1)):
    l = bpy.data.lights.new('A', 'AREA'); l.size = size; l.energy = power; l.color = color
    o = bpy.data.objects.new('A', l); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (V(target) - V(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


def point(loc, power, color=(1, 1, 1), r=.2):
    l = bpy.data.lights.new('P', 'POINT'); l.energy = power; l.color = color; l.shadow_soft_size = r
    o = bpy.data.objects.new('P', l); bpy.context.scene.collection.objects.link(o); o.location = loc
    return o


def stage(tint=(1, .82, .6), rim=(.45, .6, 1)):
    """Chessboard on a dark wooden table, a warm key light, a cold rim light."""
    b = load_set()
    t = add(bpy.data.meshes.new('table'), 'Table'); bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=60); bm.to_mesh(t.data); bm.free()
    t.location.z = -.36; t.data.materials.append(mat('table', (.035, .018, .010), .32))
    world(strength=.22)
    area((-4, -7, 8), (0, 0, .6), 2.5, 1500, tint)
    area((5, 7, 5), (0, 0, .8), 3, 1300, rim)
    area((-8, 5, 3), (0, 0, .8), 2, 500, rim)
    return b


class Cam:
    def __init__(s, lens=50, fstop=2.2):
        c = bpy.data.cameras.new('C'); s.o = bpy.data.objects.new('C', c)
        bpy.context.scene.collection.objects.link(s.o); bpy.context.scene.camera = s.o
        c.lens = lens; c.dof.use_dof = True; c.dof.aperture_fstop = fstop / 10; c.sensor_width = 36; c.clip_start = .02
        s.c = c

    def key(s, f, pos, look, focus=None, lens=None, shake=0, roll=0):
        n = lambda i: noise.noise(V((f * .55, i * 7.3, 0))) * shake
        pos = V(pos) + V((n(1), n(2), n(3))); look = V(look) + V((n(4), n(5), n(6)))
        q = (look - pos).to_track_quat('-Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(roll + n(7) * .4, 4, 'Z')
        s.o.location = pos; s.o.rotation_mode = 'QUATERNION'; s.o.rotation_quaternion = q.to_quaternion()
        s.c.dof.focus_distance = ((V(focus) if focus is not None else look) - pos).length
        s.o.keyframe_insert('location', frame=f); s.o.keyframe_insert('rotation_quaternion', frame=f)
        s.c.dof.keyframe_insert('focus_distance', frame=f)
        if lens: s.c.lens = lens; s.c.keyframe_insert('lens', frame=f)


def lerp(a, b, k): return a + (b - a) * k
def ease(k): k = min(max(k, 0), 1); return k * k * (3 - 2 * k)
def ramp(f, a, b): return min(max((f - a) / (b - a), 0), 1)
def out(k, p=3): return 1 - (1 - min(max(k, 0), 1)) ** p


def pose(o, f, loc=None, rot=None, scale=None):
    if loc is not None: o.location = loc; o.keyframe_insert('location', frame=f)
    if rot is not None: o.rotation_euler = rot; o.keyframe_insert('rotation_euler', frame=f)
    if scale is not None:
        o.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale; o.keyframe_insert('scale', frame=f)


def show(o, a=None, b=None):
    """Visible only in [a, b)."""
    for f, h in ((-10, a is not None), (a, False), (b, True)):
        if f is None: continue
        o.hide_render = h; o.keyframe_insert('hide_render', frame=f)


def keyval(owner, prop, pairs):
    for f, v in pairs: setattr(owner, prop, v); owner.keyframe_insert(prop, frame=f)


# ---------- Fracture ----------
def fracture(o, n, inner, center=None, bias=.0, cuts=None):
    """Voronoi fracture. bias > 0 pulls shards towards the point center. Returns the shard objects."""
    src = bmesh.new(); src.from_mesh(o.data)
    bmesh.ops.remove_doubles(src, verts=src.verts, dist=1e-4)
    holes = [e for e in src.edges if e.is_boundary]
    if holes: bmesh.ops.holes_fill(src, edges=holes, sides=0)
    cos = [v.co.copy() for v in src.verts]
    lo = V([min(c[i] for c in cos) for i in range(3)]); hi = V([max(c[i] for c in cos) for i in range(3)])
    seeds = []
    while len(seeds) < n:
        p = V([random.uniform(lo[i], hi[i]) for i in range(3)])
        q = random.choice(cos); p = p.lerp(V((q.x * random.random(), q.y * random.random(), q.z)), .7)
        if center is not None and random.random() < bias: p = p.lerp(center, random.random() * .8)
        seeds.append(p)
    mi = len(o.data.materials); shards = []
    base = o.matrix_world.copy()
    for i, s in enumerate(seeds):
        bm = src.copy()
        for t in sorted((t for t in seeds if t is not s), key=lambda t: (t - s).length_squared)[:28]:
            if not bm.verts: break
            mid = (s + t) / 2; no = (t - s).normalized()
            g = bm.verts[:] + bm.edges[:] + bm.faces[:]
            r = bmesh.ops.bisect_plane(bm, geom=g, plane_co=mid, plane_no=no, clear_outer=True)
            ed = [e for e in r['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
            if ed:
                fr = bmesh.ops.triangle_fill(bm, edges=ed, use_beauty=True, normal=no)
                for x in fr['geom']:
                    if isinstance(x, bmesh.types.BMFace): x.material_index = mi; x.smooth = False
        if len(bm.verts) < 4: bm.free(); continue
        c = sum((v.co for v in bm.verts), V()) / len(bm.verts)
        bmesh.ops.translate(bm, verts=bm.verts, vec=-c)
        me = bpy.data.meshes.new(f'shard{i}'); bm.to_mesh(me); bm.free()
        for m in o.data.materials: me.materials.append(m)
        me.materials.append(inner)
        so = add(me, f'shard{i}'); so.matrix_world = base @ Matrix.Translation(c)
        shards.append(so)
    src.free()
    return shards


def rbworld(end, substeps=20, gravity=-9.81):
    s = bpy.context.scene
    bpy.ops.rigidbody.world_add()
    w = s.rigidbody_world
    w.collection = bpy.data.collections.new('RB'); w.substeps_per_frame = substeps; w.solver_iterations = 12
    w.point_cache.frame_start = 1; w.point_cache.frame_end = end
    s.gravity = (0, 0, gravity)
    return w


def rigid(o, kind='ACTIVE', shape='CONVEX_HULL', mass=1, fric=.5, rest=.25, kin_until=None, animated=False):
    bpy.context.scene.rigidbody_world.collection.objects.link(o)
    b = o.rigid_body
    b.type = kind; b.collision_shape = shape; b.mass = mass; b.friction = fric; b.restitution = rest
    b.collision_margin = .004; b.use_margin = True; b.linear_damping = .03; b.angular_damping = .08
    if animated: b.kinematic = True
    if kin_until is not None:
        b.kinematic = True; b.keyframe_insert('kinematic', frame=kin_until)
        b.kinematic = False; b.keyframe_insert('kinematic', frame=kin_until + 1)
    return b


def ground(z=0):
    g = add(bpy.data.meshes.new('g'), 'Ground'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(40, 40, 2), verts=bm.verts); bm.to_mesh(g.data); bm.free()
    g.location.z = z - 1; g.hide_render = True; rigid(g, 'PASSIVE', 'BOX', fric=.7, rest=.3)
    return g


def launch(o, f, vel, spin):
    """Impulse through a kinematic run-up: two keyframes right before release."""
    o.rotation_mode = 'XYZ'
    p, r = o.location.copy(), o.rotation_euler.copy()
    pose(o, f, p, r)
    v = V(vel) / FPS; w = V(spin) / FPS
    pose(o, f + 1, p + v, Euler((r.x + w.x, r.y + w.y, r.z + w.z)))
    for fc in fcurves(o):
        for k in fc.keyframe_points: k.interpolation = 'LINEAR'


def fcurves(o):
    a = o.animation_data and o.animation_data.action
    if not a: return []
    if hasattr(a, 'fcurves'): return list(a.fcurves)
    return [fc for l in a.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves]


def linear(*objs):
    for o in objs:
        for fc in fcurves(o):
            for k in fc.keyframe_points: k.interpolation = 'LINEAR'


def simulate(end):
    """Run the physics once and bake it into keyframes. After that every frame can be rendered on its own."""
    s = bpy.context.scene
    act = [o for o in s.rigidbody_world.collection.objects if o.rigid_body and o.rigid_body.type == 'ACTIVE']
    rec = {o: [] for o in act}
    for f in range(1, end + 1):
        s.frame_set(f); dg = bpy.context.evaluated_depsgraph_get()
        for o in act: rec[o].append(o.evaluated_get(dg).matrix_world.copy())
    bpy.ops.rigidbody.world_remove()
    for o in act:
        for fc in fcurves(o):
            if fc.data_path in ('location', 'rotation_euler') or 'rigid_body' in fc.data_path:
                for l in o.animation_data.action.layers:
                    for st in l.strips:
                        for cb in st.channelbags:
                            if fc in list(cb.fcurves): cb.fcurves.remove(fc)
        o.rotation_mode = 'QUATERNION'; last = None
        for f, m in enumerate(rec[o], 1):
            q = m.to_quaternion()
            if last and q.dot(last) < 0: q.negate()
            last = q; o.location = m.translation; o.rotation_quaternion = q
            o.keyframe_insert('location', frame=f); o.keyframe_insert('rotation_quaternion', frame=f)
        linear(o)
    mv = [(rec[o][-1].translation - rec[o][0].translation).length for o in act]
    print('SIM', len(act), 'moving:', sum(x > .3 for x in mv), 'max', round(max(mv), 2), flush=True)


# ---------- Dust, sparks, flash ----------
def _puff_image(k):
    """Dust puff as a finished RGBA texture: fractal noise, lit from the top left."""
    import numpy as np
    n = 256; r = np.random.default_rng(k + 11); h = np.zeros((n, n)); amp = 1
    for o in range(2, 8):
        m = 2 ** o; g = r.random((m + 1, m + 1)); x = np.linspace(0, m, n, endpoint=False); i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f)
        a = g[i][:, i] * (1 - f) + g[i][:, i + 1] * f; b = g[i + 1][:, i] * (1 - f) + g[i + 1][:, i + 1] * f
        h += amp * (a * (1 - f[:, None]) + b * f[:, None]); amp *= .44
    h = (h - h.min()) / (h.max() - h.min()); y, x = np.mgrid[-1:1:n * 1j, -1:1:n * 1j]; d = np.sqrt(x * x + y * y)
    al = np.clip((1 - d) * 1.5, 0, 1) * np.clip(h * 1.9 - .55, 0, 1); al = np.clip(al, 0, 1) ** 1.15
    gy, gx = np.gradient(h * np.clip(1.2 - d, 0, 1)); sh = np.clip(.86 + (gy * .75 - gx * .6) * 9 + y * .2, .45, 1.2)
    px = np.dstack([sh, sh, sh, al]).astype('f4')
    im = bpy.data.images.new(f'puff{k}', n, n, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
    im.pixels.foreach_set(px.ravel()); im.update(); return im


def puff_mat(col, dens, k=0):
    m = bpy.data.materials.new('puff'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    N = nt.nodes.new; L = nt.links.new
    def mul(a, b, clamp=True):
        q = N('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.use_clamp = clamp; L(a, q.inputs[0])
        if isinstance(b, (int, float)): q.inputs[1].default_value = b
        else: L(b, q.inputs[1])
        return q.outputs[0]
    im = N('ShaderNodeTexImage'); im.image = _puff_image(k); im.extension = 'CLIP'
    tc = N('ShaderNodeTexCoord'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, .5, .5); mp.inputs['Location'].default_value = (.5, .5, 0)
    L(tc.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], im.inputs[0])
    oi = N('ShaderNodeObjectInfo'); sep = N('ShaderNodeSeparateColor'); L(oi.outputs['Color'], sep.inputs[0])
    lp = N('ShaderNodeLightPath'); mr = N('ShaderNodeMapRange'); mr.inputs[1].default_value = .9; mr.inputs[2].default_value = 2.6      # never right in front of the lens
    L(lp.outputs['Ray Length'], mr.inputs[0])
    al = mul(mul(mul(im.outputs['Alpha'], sep.outputs[0]), dens * .62), mr.outputs[0])
    em = N('ShaderNodeEmission'); em.inputs[0].default_value = (*col, 1); L(mul(mul(im.outputs['Color'], .5, False), sep.outputs[1], False), em.inputs[1])
    tr = N('ShaderNodeBsdfTransparent'); mx = N('ShaderNodeMixShader'); L(al, mx.inputs[0]); L(tr.outputs[0], mx.inputs[1]); L(em.outputs[0], mx.inputs[2])
    o = N('ShaderNodeOutputMaterial'); L(mx.outputs[0], o.inputs[0]); m.cycles.emission_sampling = 'NONE'
    return m


def dust(cam, f0, end, origin, n=22, speed=2.4, up=1.0, size=.9, col=(.55, .5, .45), dens=2.4, life=60, ring=True, tscale=lambda f: 1, dirv=None):
    n = min(n, 9 + n * 2 // 5); life *= .72; dens *= 1.25; ms = []      # every extra puff costs render time everywhere
    for k in range(3):
        me = bpy.data.meshes.new('puff'); bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=16, radius=1); bm.to_mesh(me); bm.free()
        me.materials.append(puff_mat(col, dens, k)); ms.append(me)
    for i in range(n):
        o = add(ms[i % 3], 'puff'); o.rotation_mode = 'XYZ'; o.visible_shadow = o.visible_glossy = o.visible_diffuse = o.visible_transmission = False
        an = random.uniform(0, math.tau); sp = speed * random.uniform(.35, 1)
        v = V((math.cos(an) * sp, math.sin(an) * sp, up * random.uniform(.1, 1)))
        if dirv is not None: v = V(dirv) * random.uniform(.2, 1) + v * .25
        p = V(origin) + V((random.uniform(-.2, .2), random.uniform(-.2, .2), random.uniform(.05, .3)))
        s0 = size * random.uniform(.5, 1.1); roll = random.uniform(0, 6); age = 0; spin = random.uniform(-.6, .6)
        c = o.constraints.new('COPY_ROTATION'); c.target = cam.o
        gone = end + 1
        for f in range(f0, end + 1):
            dt = tscale(f) / FPS; age += dt; v *= math.exp(-2.2 * dt); p = p + v * dt + V((0, 0, .12 * dt))
            k = age * FPS / life
            if k >= .76: gone = f; break
            pose(o, f, p, None, s0 * (.35 + 1.5 * out(k * 1.6)))
            o.color = (max(0, min(1, k * 25) * (1 - k * 1.3)) ** 1.5, 1 + 3.2 * math.exp(-(f - f0) * .55), 0, 1); o.keyframe_insert('color', frame=f)
        show(o, f0, gone)          # remove faded puffs completely, otherwise they keep costing render time


def sparks(f0, end, origin, n=60, speed=6, col=(1, .45, .1), power=40, tscale=lambda f: 1, dirv=None, size=.012, life=1.1):
    m = mat('spark', col, emit=power, ecol=col)
    me = bpy.data.meshes.new('spark'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=size); bm.to_mesh(me); bm.free()
    me.materials.append(m)
    for i in range(n):
        o = add(me, 'spark'); show(o, f0, None)
        v = V((random.gauss(0, 1), random.gauss(0, 1), abs(random.gauss(0, 1)) * 1.1)).normalized() * speed * random.uniform(.3, 1)
        if dirv is not None: v = V(dirv) * random.uniform(.4, 1.1) + v * .45
        p = V(origin); age = 0; L = life * random.uniform(.5, 1.2)
        for f in range(f0, end + 1):
            dt = tscale(f) / FPS; age += dt; v.z -= 9.8 * dt; v *= math.exp(-.7 * dt); p = p + v * dt
            if p.z < .02: p.z = .02; v.z = abs(v.z) * .45; v.x *= .7; v.y *= .7
            pose(o, f, p, V((1, 0, 0)).rotation_difference(v.normalized()).to_euler() if v.length > .01 else None,
                 (1 + v.length * .7, 1, 1) if age < L else 0)
        linear(o)


def flash(f0, loc, power, col=(1, .6, .25), dur=5):
    p = point(loc, 0, col, .3)
    keyval(p.data, 'energy', [(f0 - 1, 0), (f0, power), (f0 + dur, 0)])
    return p
