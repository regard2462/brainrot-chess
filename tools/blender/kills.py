#!/usr/bin/env python3
"""Rendert die Kill-Cutscenes.

  BRAINROT_ASSETS=assets python3 kills.py <szene> <angreifer> <opfer> <ausgabeordner> [--preview]
  z. B.  python3 kills.py rook wr bp out/wrxbp
Danach mit ffmpeg zu MP4 packen (siehe render_all.py).
"""
import time
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *


class Time:
    """Zeitlupe: speed(f) = Weltgeschwindigkeit, tau(f) = vergangene Weltsekunden seit Bild 1."""
    last = None
    def __init__(s, pts, end):
        Time.last = s; s.pts = pts; s.t = [0, 0]
        for f in range(1, end + 60): s.t.append(s.t[-1] + s.speed(f) / FPS)
    def speed(s, f):
        p = s.pts
        if f <= p[0][0]: return p[0][1]
        for (a, x), (b, y) in zip(p, p[1:]):
            if f <= b: return lerp(x, y, ease(ramp(f, a, b)))
        return p[-1][1]
    def since(s, f, f0): return s.t[f] - s.t[f0]


def inner_mat(code):
    """Bruchfläche: rohes Material mit glühenden Adern."""
    c = (.82, .78, .72) if code[0] == 'w' else (.05, .045, .05)
    m = mat('bruch', c, .78); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 9; n.inputs['Detail'].default_value = 8
    tc = nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .7; bp.inputs['Distance'].default_value = .04
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs[0], b.inputs['Normal'])
    return m


def crowd(skip=()):
    """Gaffer im Hintergrund. Hüpfen beim Einschlag."""
    o = []
    for i, (c, x, y) in enumerate((('bp', -2, 2), ('wn', -1, 3), ('bk', 0, 3), ('wp', 1, 2), ('bb', 2, 3), ('wq', 3, 3), ('br', -3, 3), ('wp', -4, 2), ('bp', 4, 2), ('wb', -2, 4), ('bn', 1, 4))):
        p = piece(c, (x * SQ, y * SQ, 0), math.radians(-90 + random.uniform(-14, 14))); o.append(p)
    return o


def crowd_jump(cr, f, tm, end, h=2.2):
    for p in cr:
        x, y, _ = p.location; v = h * random.uniform(.6, 1.1); r = p.rotation_euler.copy()
        for g in range(f, end + 1):
            t = tm.since(g, f); z = max(0, v * t - 4.9 * t * t)
            w = math.sin(t * 16) * .12 * math.exp(-t * 2.2)
            pose(p, g, (x, y, z), (w, w * .6, r.z))
        linear(p)


def shatter(v, f, end, tm, n, code, center, vel, bias=.5, grav=-9.81, spin=9):
    """Opfer -> Splitter ab Bild f, vel(p) liefert die Startgeschwindigkeit."""
    show(v, None, f)
    bpy.context.scene.frame_set(f); bpy.context.view_layer.update()
    ch = [m for m in (v.constraints or [])]
    sh = fracture(v, n, inner_mat(code), center, bias)
    w = rbworld(end, 30, grav)
    for g in range(1, end + 1): w.time_scale = tm.speed(g); w.keyframe_insert('time_scale', frame=g)
    ground()
    for o in sh:
        o.data.polygons.foreach_set('use_smooth', [p.material_index == 0 for p in o.data.polygons])
        show(o, f, None)
        vol = max(.0005, o.dimensions.x * o.dimensions.y * o.dimensions.z)
        rigid(o, mass=vol * 60, fric=.55, rest=.3, kin_until=f + 1)
        k = 1 / (1 + vol * 25)
        launch(o, f, V(vel(o.location)) * tm.speed(f), V([random.gauss(0, spin) * k for _ in range(3)]) * tm.speed(f))
    return sh


def go(end):
    s = bpy.context.scene; s.frame_start = 1; s.frame_end = end
    if s.rigidbody_world:
        s.rigidbody_world.point_cache.frame_end = end
        simulate(end)
    return end


# ------------------------------------------------------------------ Turm
def rook(A, Vc):
    """THE ROOOOK fällt aus dem Orbit."""
    end = 92; hit = 27
    stage(); cr = crowd(); cam = Cam(32, 2.0)
    tm = Time([(1, 1), (hit + 2, 1), (hit + 5, .09), (62, .13), (76, 1)], end)
    v = piece(Vc, (0, 0, 0), math.pi); r = piece(A, (0, 0, 30))
    H = v.dimensions.z
    for f in range(1, hit + 1):
        k = ease(ramp(f, 6, 16)); t = ease(ramp(f, 17, 20))
        pose(v, f, (0, 0, 0), (0, -.20 * k + .03 * math.sin(f * 2.6) * t, math.pi))
    for f in range(1, end + 1):
        if f < hit: z = 46 * (1 - ramp(f, 12, hit)) ** 1.25
        else: t = tm.since(f, hit); z = abs(math.sin(min(t * 9, math.pi))) * .10 * math.exp(-t * 3)
        pose(r, f, (0, 0, z), (0, 0, f * .03 + (.9 * out(ramp(f, 72, 84)) if f > 72 else 0)))
    linear(r, v); show(r, 11, None)
    glow = point((0, 0, 3), 0, (1, .45, .12), .5)
    for f in range(12, hit + 1): glow.location = (0, 0, max(.9, r_z(f, hit) - .2)); glow.keyframe_insert('location', frame=f)
    keyval(glow.data, 'energy', [(11, 0), (hit - 1, 900), (hit, 6000), (hit + 7, 0)])
    def vel(p):
        d = V((p.x, p.y, 0)); d = d.normalized() if d.length > .01 else V((random.gauss(0, 1), random.gauss(0, 1), 0)).normalized()
        return d * random.uniform(3.2, 8.5) + V((0, 0, random.uniform(.8, 5.2)))
    shatter(v, hit, end, tm, 72, Vc, V((0, 0, H)), vel)
    dust(cam, hit, end, (0, 0, .05), 34, 5.5, .7, 1.0, tscale=tm.speed, life=70, dens=1.9)
    sparks(hit, end, (0, 0, .15), 90, 9, tscale=tm.speed)
    crowd_jump(cr, hit, tm, end)
    for f in range(1, end + 1):
        sh = (.012 if f < hit else .012 + .5 * math.exp(-(f - hit) * .32))
        if f < hit:
            k = ease(ramp(f, 1, 12)); u = ease(ramp(f, 9, 17)) * (1 - ease(ramp(f, 20, hit)))
            cam.key(f, (lerp(2.3, 1.5, k), lerp(-2.6, -1.9, k), .22), (0, 0, lerp(.55, .75, k) + 1.5 * u), focus=(0, 0, H * .7), shake=sh)
        else:
            a = -.95 + .75 * ease(ramp(f, hit, 74)) ; R = lerp(3.4, 2.4, ease(ramp(f, 66, 88)))
            cam.key(f, (math.cos(a) * R, math.sin(a) * R, lerp(.35, .62, ease(ramp(f, 60, 84)))), (0, 0, .62), focus=(math.cos(a) * .3, math.sin(a) * .3, .6), shake=sh)
    return go(end)

def r_z(f, hit): return 46 * (1 - ramp(f, 12, hit)) ** 1.25


# ------------------------------------------------------------------ Springer
def knight(A, Vc):
    """Anlauf, Rückwärtssalto, Roundhouse-Kick."""
    end = 88; hit = 36
    stage(); cr = crowd(); cam = Cam(36, 2.2)
    tm = Time([(1, 1), (hit + 1, 1), (hit + 4, .10), (68, .14), (78, 1)], end)
    v = piece(Vc, (0, 0, 0), math.pi); n = piece(A, (-6, 0, 0)); H = v.dimensions.z
    for f in range(1, end + 1):
        if f <= 22:                                  # drei Galoppsprünge
            k = (f - 1) / 21; h = (k * 3) % 1
            pose(n, f, (-6.2 + 3.6 * k, 0, math.sin(h * math.pi) * .38), (0, .30 * math.cos(h * math.pi), 0))
        elif f <= hit:                               # Salto
            k = ramp(f, 22, hit)
            pose(n, f, (lerp(-2.6, -.62, k), 0, 1.75 * math.sin(k * math.pi * .86) + .12 * k), (0, -math.tau * ease(k) - .95 * ease(ramp(k, .6, 1)), 0))
        else:                                        # Durchschwung und Landung
            t = tm.since(f, hit); k = min(t / .62, 1)
            z = max(0, .82 + 1.6 * t - 4.9 * t * t) if k < 1 else 0
            pose(n, f, (-.62 + 1.7 * out(k, 2), 0, z), (0, -math.tau - .95 - (math.tau - .95) * ease(k) + .07 * math.sin(t * 20) * math.exp(-t * 4) * (k >= 1), 0))
    linear(n)
    for f in range(1, hit + 1): pose(v, f, (0, 0, 0), (.02 * math.sin(f * 2.2) * ramp(f, 16, 22), -.10 * ease(ramp(f, 22, 32)), math.pi))
    top = V((-.2, 0, H * .72))
    def vel(p):
        near = math.exp(-(p - top).length * 1.6)
        return V((random.uniform(4, 9.5) * near + .7, random.gauss(0, 1.7) * near, random.uniform(.6, 4.2) * near))
    shatter(v, hit, end, tm, 64, Vc, top, vel, .6)
    dust(cam, hit, end, (0, 0, H * .6), 14, 2.5, .6, .55, tscale=tm.speed, dirv=(3.5, 0, .5), dens=1.6)
    for f0, x in ((8, -5), (15, -3.8), (22, -2.6)): dust(cam, f0, end, (x, 0, 0), 5, 1.4, .3, .4, tscale=tm.speed, life=26)
    sparks(hit, end, top, 70, 7, tscale=tm.speed, dirv=(7, 0, 2))
    flash(hit, (-.3, -.5, H * .8), 1500, (1, .85, .6), 4)
    crowd_jump(cr, hit, tm, end, 1.2)
    for f in range(1, end + 1):
        sh = .02 + (.0 if f < hit else .32 * math.exp(-(f - hit) * .35))
        if f < hit:
            k = ease(ramp(f, 1, hit)); x = lerp(-5.0, -.9, k)
            cam.key(f, (x + .9, -3.7 + .3 * k, .55), (x + .1 + .5 * k, 0, .62 + .45 * math.sin(ramp(f, 22, hit) * math.pi)), focus=(x - .6, 0, .6), shake=sh)
        else:
            k = ease(ramp(f, hit, 72)); a = -1.55 + .85 * k; R = 3.3 + .5 * k
            cam.key(f, (.55 + math.cos(a) * R, math.sin(a) * R, .5 + .2 * k), (lerp(-.3, .85, k), 0, .72), focus=(lerp(-.1, .95, k), 0, .8), shake=sh)
    return go(end)


# ------------------------------------------------------------------ Läufer
def bishop(A, Vc):
    """Ein Schnitt. Stille. Dann rutscht alles auseinander."""
    end = 96; slash = 24; slip = 50
    stage((1, .75, .55), (.4, .6, 1)); cr = crowd(); cam = Cam(42, 2.0)
    tm = Time([(1, 1), (slip, 1), (slip + 3, .32), (76, .32), (84, 1)], end)
    v = piece(Vc, (0, 0, 0), math.pi); b = piece(A, (-3.2, -.62, 0)); H = v.dimensions.z
    kat = prop('antique_katana_01', 2.1)
    for f in range(1, end + 1):
        if f < 18: x = -3.2 + .25 * ramp(f, 1, 18); lean = -.12 * ease(ramp(f, 8, 18))
        elif f <= slash + 2: k = ease(ramp(f, 18, slash + 2)); x = lerp(-2.95, 2.1, k); lean = .5 * math.sin(k * math.pi)
        else: x = 2.1 + .12 * out(ramp(f, slash + 2, slash + 14)); lean = -.16 * math.exp(-(f - slash - 2) * .2) * math.cos((f - slash) * .7)
        pose(b, f, (x, -.62, 0), (0, lean, 0))
        # Klinge: steht aufrecht, holt aus, zieht durch, wird abgeschüttelt
        if f < 18: r = (0, lerp(0, -.7, ease(ramp(f, 6, 18))), 0); p = (x + .1, -.18, lerp(.95, 1.05, ramp(f, 6, 18)))
        elif f <= slash + 2: k = ease(ramp(f, 18, slash + 2)); r = (lerp(0, 1.15, ease(k * 2)), lerp(-.7, 1.9, k), 0); p = (x + .45 * math.sin(k * math.pi), -.12, .95 - .25 * k)
        else: k = out(ramp(f, slash + 4, slash + 20)); r = (lerp(1.15, 0, k), lerp(1.9, math.pi + .35, k), 0); p = (x - .02, -.15 - .1 * k, lerp(.7, .98, k))
        pose(kat, f, p, r)
    linear(b, kat)
    for f in range(1, slash + 1): pose(v, f, (0, 0, 0), (0, .02 * math.sin(f * 2.4) * ramp(f, 12, 18), math.pi))
    # drei parallele Schnitte
    show(v, None, slash)
    bpy.context.view_layer.update()
    hot = mat('glut', (.9, .5, .25) if Vc[0] == 'w' else (.12, .05, .04), .6, emit=30, ecol=(1, .28, .04))
    e = hot.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
    for f, x in ((slash, 34), (slip, 9), (slip + 24, .5)): e.default_value = x; e.keyframe_insert('default_value', frame=f)
    no = V((-math.sin(.52), 0, math.cos(.52))); parts = []; hs = [H * .30, H * .52, H * .74]
    for i in range(4):
        o = piece(Vc, (0, 0, 0), math.pi); bm = bmesh.new(); bm.from_mesh(o.data); o.rotation_euler.z = 0
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi, 3, 'Z'))
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        he = [q for q in bm.edges if q.is_boundary]
        if he: bmesh.ops.holes_fill(bm, edges=he, sides=0)
        o.data.materials.append(hot)
        for j, sgn in ((i - 1, -1), (i, 1)):
            if not 0 <= j < 3: continue
            r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, hs[j]), plane_no=no * sgn, clear_outer=True)
            ed = [q for q in r['geom_cut'] if isinstance(q, bmesh.types.BMEdge)]
            if ed:
                for q in bmesh.ops.triangle_fill(bm, edges=ed, use_beauty=True, normal=no * sgn)['geom']:
                    if isinstance(q, bmesh.types.BMFace): q.material_index = 1; q.smooth = False
        c = sum((q.co for q in bm.verts), V()) / len(bm.verts); bmesh.ops.translate(bm, verts=bm.verts, vec=-c)
        bm.to_mesh(o.data); bm.free(); o.location = c; show(o, slash, None); parts.append(o)
    w = rbworld(end, 40)
    for g in range(1, end + 1): w.time_scale = tm.speed(g); w.keyframe_insert('time_scale', frame=g)
    ground()
    along = V((-math.cos(.52), 0, -math.sin(.52)))
    for i, o in enumerate(parts):
        if i == 0: rigid(o, 'PASSIVE', 'CONVEX_HULL', fric=.05, rest=.1); continue
        f0 = slip + (3 - i) * 5
        p0 = o.location.copy()
        for f in range(slip - 8, f0 + 1): pose(o, f, p0 + along * .05 * ease(ramp(f, slip - 8, f0)))
        rigid(o, mass=1.5, fric=.03, rest=.12, kin_until=f0 + 1)
        pose(o, f0 + 1, p0 + along * (.05 + (.45 + .12 * i) / FPS), (0, -.012 * i, 0))
        pose(o, f0, p0 + along * .05, (0, 0, 0)); linear(o)
    # Schnittblitz
    sl = add(bpy.data.meshes.new('slash'), 'slash'); bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=48, radius=1); bm.to_mesh(sl.data); bm.free()
    sl.data.materials.append(mat('schnitt', (1, 1, 1), emit=28, ecol=(.65, .85, 1))); sl.visible_shadow = False
    for f in range(slash - 2, slash + 6): pose(sl, f, (0, -.05, H * .55), (.03, -.52, 0), (2.6 * out(ramp(f, slash - 3, slash)), .02 * (1 - ramp(f, slash, slash + 5)), 1))
    show(sl, slash - 2, slash + 5)
    flash(slash, (0, -1.2, 1), 1100, (.6, .8, 1), 4)
    sparks(slash, end, (0, 0, H * .55), 55, 5, dirv=(5, 0, 1.5), tscale=tm.speed)
    dust(cam, slip + 22, end, (-.4, 0, 0), 10, 1.6, .3, .5, tscale=tm.speed, dens=1.6)
    for f in range(1, end + 1):
        sh = .008 + .16 * math.exp(-abs(f - slash) * .5)
        if f < slash + 1:
            k = ease(ramp(f, 14, slash)); cam.key(f, (lerp(-1.5, .6, k), lerp(-4.6, -5.0, k), .55), (lerp(-2.0, .3, k), lerp(-.5, -.2, k), .85), focus=(lerp(-3, 0, k), -.4, .7), shake=sh)
        else:
            k = ease(ramp(f, slash + 1, slip)); m = ease(ramp(f, slip, 84))
            cam.key(f, (lerp(.6, -1.7, k) + .3 * m, lerp(-5.0, -3.5, k), lerp(.55, .5, k)), (lerp(.6, .45, k) - .25 * m, 0, .72 - .08 * m), focus=(0, 0, .6), shake=sh)
    return go(end)


# ------------------------------------------------------------------ Dame
def queen(A, Vc):
    """Telekinese: heben, zerlegen, implodieren, Feierabend."""
    end = 100; crack = 38; imp = 62; boom = 70
    stage((.95, .7, 1), (.6, .35, 1)); cr = crowd(); cam = Cam(38, 2.0)
    tm = Time([(1, 1), (boom + 1, 1), (boom + 4, .16), (end - 10, .3)], end)
    v = piece(Vc, (.7, 0, 0), math.pi); q = piece(A, (-1.9, .1, 0)); H = v.dimensions.z; C = V((.7, 0, .95 + H / 2))
    for f in range(1, end + 1):
        k = ease(ramp(f, 4, 22)); u = ease(ramp(f, boom - 3, boom + 6)); pose(q, f, (-1.9 - .1 * u, .1, .16 * k + .02 * math.sin(f * .2)), (0, .10 * k - .22 * math.sin(u * math.pi), .5 * f / 24))
    for f in range(1, crack + 1):
        k = ease(ramp(f, 8, 34)); tr = .03 * ramp(f, 14, crack)
        pose(v, f, (.7 + random.gauss(0, tr * .4), random.gauss(0, tr * .4), .95 * k), (.35 * k * math.sin(f * .21), .4 * k * math.sin(f * .17), math.pi + 1.1 * k * k))
    linear(v); show(v, None, crack)
    bpy.context.scene.frame_set(crack); bpy.context.view_layer.update()
    sh = fracture(v, 84, inner_mat(Vc), None, 0)
    core = mat('kern', (1, 1, 1), emit=90, ecol=(.62, .22, 1)); ko = add(bpy.data.meshes.new('k'), 'kern'); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); bm.to_mesh(ko.data); bm.free(); ko.data.materials.append(core)
    for f in range(crack, end + 1): pose(ko, f, C, None, .015 + .075 * ease(ramp(f, crack, imp)) + .10 * ease(ramp(f, imp, boom)) if f < boom else max(0, .3 * (1 - ramp(f, boom, boom + 3))))
    show(ko, crack, boom + 3)
    for o in sh:
        o.data.polygons.foreach_set('use_smooth', [p.material_index == 0 for p in o.data.polygons]); show(o, crack, None)
        p0 = o.location.copy(); r0 = o.rotation_euler.copy(); d = p0 - C; ex = V((random.gauss(0, .34), random.gauss(0, .34), random.gauss(0, .12))); far = random.uniform(1.35, 2.3); w = [random.gauss(0, 1) for _ in range(3)]; sw = random.uniform(.7, 1.3)
        for f in range(crack, boom + 1):
            k = out(ramp(f, crack, imp), 2); i = ramp(f, imp, boom) ** 3; m = lerp(lerp(1, far, k), .05, i); a = sw * (1.2 * k + 5 * i)
            e = V((d.x * math.cos(a) - d.y * math.sin(a), d.x * math.sin(a) + d.y * math.cos(a), d.z * lerp(1, .7, k))) + ex * k
            pose(o, f, C + e * m, (r0.x + w[0] * (k + 3 * i), r0.y + w[1] * (k + 3 * i), r0.z + w[2] * (k + 3 * i) + a), lerp(1, .55, i))
        p = o.location.copy(); r = o.rotation_euler.copy()
        dv = V([random.gauss(0, 1) for _ in range(3)]).normalized(); vv = dv * random.uniform(3.5, 9) + V((0, 0, 1.5)); lo = min(o.dimensions) * .3
        for f in range(boom + 1, end + 1):
            dt = tm.speed(f) / FPS; vv.z -= 9.8 * dt; p = p + vv * dt; f_ = 1.0
            if p.z < lo: p.z = lo; vv = V((vv.x * .6, vv.y * .6, abs(vv.z) * .3)); w = [x * .5 for x in w]
            r = Euler([a + b * 7 * dt for a, b in zip(r, w)]); pose(o, f, p, r, lerp(.55, 1, ramp(f, boom, boom + 4)))
        linear(o)
    a1 = point((.7, -.9, .3), 0, (.55, .2, 1), .4); keyval(a1.data, 'energy', [(6, 0), (30, 260), (imp, 420), (boom, 900), (boom + 6, 0)])
    a2 = point((-1.9, -.7, .5), 0, (.7, .25, 1), .3); keyval(a2.data, 'energy', [(4, 0), (20, 110), (boom, 220), (boom + 10, 60)])
    a3 = point(C, 0, (.7, .35, 1), .1); keyval(a3.data, 'energy', [(crack, 0), (imp, 500), (boom - 1, 1500), (boom, 9000), (boom + 8, 0)])
    sparks(boom, end, C, 110, 10, (.6, .25, 1), 60, tm.speed)
    dust(cam, boom, end, C, 20, 4.5, .4, .8, (.42, .36, .55), 1.5, 60, tscale=tm.speed)
    crowd_jump(cr, boom, tm, end, 1.5)
    for f in range(1, end + 1):
        k = ease(ramp(f, 1, crack)); m = ease(ramp(f, crack, imp)); z = ease(ramp(f, boom, boom + 22)); s = .01 + .03 * ramp(f, 20, boom) + (.5 * math.exp(-(f - boom) * .3) if f >= boom else 0)
        cam.key(f, (lerp(-1.1, -.5, k) + .5 * m - .6 * z, lerp(-4.7, -4.9, k) + .5 * m - .4 * z, lerp(.4, .5, k) + .2 * z), (lerp(-.7, -.25, k) + .3 * m - .5 * z, 0, lerp(.75, 1.15, k) + .12 * m - .35 * z), focus=(.6 - 1.6 * ease(ramp(f, 84, 94)), -.1, 1), shake=s)
    return go(end)


# ------------------------------------------------------------------ König
def king(A, Vc):
    """Bonk mit dem Kriegshammer, Trümmer fliegen in die Kamera."""
    end = 92; hit = 32
    stage((1, .8, .55), (.5, .65, 1)); cr = crowd(); cam = Cam(30, 2.2)
    tm = Time([(1, 1), (hit + 1, 1), (hit + 4, .10), (70, .13), (80, 1)], end)
    v = piece(Vc, (0, 0, 0), math.pi); k_ = piece(A, (-1.75, .15, 0)); H = v.dimensions.z
    ham = prop('ornate_war_hammer', 2.9); L = ham.dimensions.z
    head_up = max((abs(p.co.x), p.co.z) for p in ham.data.vertices)[1] > 0
    ham.data.transform(Matrix.Rotation(0 if head_up else math.pi, 4, 'Y')); ham.data.transform(Matrix.Translation((0, 0, L * .36)))   # Drehpunkt im Griff
    for f in range(1, end + 1):
        back = ease(ramp(f, 4, 22)); sw = ramp(f, 26, hit) ** 2.2
        t = tm.since(f, hit) if f > hit else 0
        yaw = lerp(lerp(.2, -2.55, back), 0, sw) + (1.9 * out(min(t / .5, 1), 2) if f > hit else 0)
        lift = lerp(.15, .5, back) * (1 - sw)
        # Stiel liegt waagerecht, Hammer kreist um den König
        ham.rotation_mode = 'XYZ'
        pose(ham, f, (-1.35, .02, H * .62 + lift), (0, math.pi / 2 - .15 * (1 - sw), yaw))
        pose(k_, f, (-1.75, .15, .22 * math.sin(math.pi * ramp(f, 24, hit + 1))), (0, -.12 * back * (1 - sw) + .1 * sw * math.exp(-t * 5), yaw * .55))
    linear(ham, k_)
    for f in range(1, hit + 1): pose(v, f, (0, 0, 0), (.03 * math.sin(f * 2.7) * ramp(f, 12, 20), .10 * ease(ramp(f, 14, 24)), math.pi))
    c = V((-.25, 0, H * .62))
    def vel(p):
        n = math.exp(-(p - c).length * 1.2); return V((random.uniform(5, 11) * n + 1, random.gauss(0, 2.4) * n, random.uniform(-.2, 3.6) * n + .4))
    shatter(v, hit, end, tm, 80, Vc, c, vel, .6)
    dust(cam, hit, end, (0, 0, H * .5), 18, 3, .5, .6, tscale=tm.speed, dirv=(4, 0, .6), dens=1.6)
    sparks(hit, end, c, 100, 9, tscale=tm.speed, dirv=(8, 0, 1.5))
    flash(hit, (-.2, -.6, H * .8), 2500, (1, .8, .5), 4); crowd_jump(cr, hit, tm, end, 1.6)
    for f in range(1, end + 1):
        s = .01 + (.42 * math.exp(-(f - hit) * .3) if f >= hit else 0); k = ease(ramp(f, 1, hit)); m = ease(ramp(f, hit, 74)); e = ease(ramp(f, 74, 90))
        cam.key(f, (lerp(2.9, 2.5, k) + .7 * m - 2.0 * e, lerp(-2.6, -1.5, k) - .7 * m - .9 * e, lerp(.75, .42, k) + .15 * m), (lerp(-.6, -.3, k) - .8 * e, 0, .72), focus=(lerp(-.1, .3, m) - 1.9 * e, 0, .7), shake=s)
    return go(end)


# ------------------------------------------------------------------ Bauer
def pawn(A, Vc):
    """Bauer holt die Kanone."""
    end = 90; fire = 34; hit = 36
    stage(); cr = crowd(); cam = Cam(36, 2.2)
    tm = Time([(1, 1), (fire - 1, 1), (fire + 1, .35), (hit + 1, .35), (hit + 3, .08), (68, .12), (78, 1)], end)
    v = piece(Vc, (.6, 0, 0), math.pi); H = v.dimensions.z
    root, P = prop('cannon_01', 1.15)
    for n, o in P.items():
        if 'ball' in n: o.hide_render = True
    b = P['cannon_01_barrel']; bb = [p.co for p in b.data.vertices]
    # Mündung = schmaleres y-Ende suchen, Kanone auf +X drehen
    ys = [p.y for p in bb]; muz = min(ys) if abs(min(ys)) > max(ys) else max(ys)
    rotz = math.radians(90) if muz < 0 else math.radians(-90); half = abs(muz)
    zlo = min(p.co.z for o in P.values() for p in o.data.vertices); mz = sum(p.z for p in bb if abs(p.y - muz) < .1) / max(1, sum(abs(p.y - muz) < .1 for p in bb))
    p_ = piece(A, (-4, .0, 0)); X = -2.55
    for f in range(1, end + 1):
        k = out(ramp(f, 1, 20), 2); t = tm.since(f, fire) if f > fire else 0
        rec = -.75 * out(min(t / .35, 1)) if t else 0; x = lerp(-6.0, X, k) + rec
        root.location = (x, 0, -zlo + .10 * math.sin(min(t / .3, 1) * math.pi)); root.rotation_euler = (0, 0, rotz); root.keyframe_insert('location', frame=f); root.keyframe_insert('rotation_euler', frame=f)
        hop = abs(math.sin(ramp(f, 1, 20) * math.pi * 3)) * .16
        pose(p_, f, (x - 1.15 - .25 * (t > 0) * min(t * 4, 1), .75 * ease(ramp(f, 18, 27)), hop), (0, -.35 * math.sin(min(t / .5, 1) * math.pi) + .1 * math.sin(ramp(f, 1, 20) * 9.4), 0))
        for i in range(1, 5):
            w = P[f'cannon_01_wheel_0{i}']
    linear(root, p_)
    mx = X + half; M = V((mx, 0, mz - zlo))
    ball = add(bpy.data.meshes.new('ball'), 'ball'); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=.135); bm.to_mesh(ball.data); bm.free()
    for q in ball.data.polygons: q.use_smooth = True
    ball.data.materials.append(mat('eisen', (.09, .085, .08), .38, 1)); show(ball, fire, None)
    th = tm.since(hit, fire); sp = (.6 - .22 - mx) / th
    for f in range(fire, end + 1):
        t = tm.since(f, fire); x = mx + sp * t if f <= hit else .38 + (t - th) * 9; pose(ball, f, (x, 0, M.z), (0, t * 20, 0))
    linear(ball)
    for f in range(1, hit + 1): pose(v, f, (.6, 0, 0), (.03 * math.sin(f * 2.9) * ramp(f, 14, 22), .12 * ease(ramp(f, 16, 26)), math.pi))
    c = V((.45, 0, M.z))
    def vel(p):
        n = math.exp(-(p - c).length * 1.5); d = p - c; return V((random.uniform(3, 8) * n + .5, d.y * 14 * n + random.gauss(0, 1), d.z * 9 * n + random.uniform(.3, 3) * n))
    shatter(v, hit, end, tm, 80, Vc, c, vel, .65)
    sparks(8, fire, (X - .9, 0, M.z + .22), 26, 1.2, (1, .6, .15), 60, life=.5)
    sparks(fire, end, M, 70, 9, (1, .5, .12), 60, tm.speed, dirv=(9, 0, .6)); sparks(hit, end, c, 50, 6, tscale=tm.speed, dirv=(5, 0, 1))
    dust(cam, fire, end, M, 26, 2.0, .7, .62, (.62, .6, .58), 2.6, 80, tscale=lambda f: max(tm.speed(f), .22), dirv=(5.5, 0, .4))
    dust(cam, hit, end, c, 10, 2, .4, .5, tscale=tm.speed, dirv=(3, 0, .3), dens=1.4)
    flash(fire, M + V((.35, -.3, .1)), 5200, (1, .55, .18), 6); crowd_jump(cr, fire, tm, end, 1.4)
    fl = add(ball.data.copy(), 'feuer'); fl.data.materials.clear(); fl.data.materials.append(mat('feuer', (1, .6, .2), emit=70, ecol=(1, .42, .08))); show(fl, fire, fire + 3)
    for f in range(fire, fire + 4): pose(fl, f, M + V((.25 * (f - fire + 1), 0, 0)), None, (2.6 + (f - fire), 1.5 - .3 * (f - fire), 1.5 - .3 * (f - fire)))
    for f in range(1, end + 1):
        s = .012 + (.36 * math.exp(-(f - fire) * .22) if f >= fire else 0); k = ease(ramp(f, 1, 24)); m = ease(ramp(f, fire - 5, hit + 2)); g = ease(ramp(f, hit + 2, 70)); e = ease(ramp(f, 72, 88))
        cam.key(f, (lerp(-1.4, -1.9, k) + 1.9 * m + .6 * g - 1.9 * e, lerp(-3.4, -3.3, k) - .7 * m - .1 * g - .2 * e, lerp(.35, .6, k) + .1 * e), (lerp(-3.2, -2.5, k) + 2.5 * m + .35 * g - 3.3 * e, 0, .62), focus=(lerp(-3.2, -2.6, k) + 3.0 * m - 3.9 * e, 0, .6), shake=s)
    return go(end)


# ------------------------------------------------------------------ En passant
def enpassant(A, Vc):
    """Ein Ziegelstein. Er ist Pflicht."""
    end = 96; hit = 28
    stage(); cr = crowd(); cam = Cam(34, 2.2)
    tm = Time([(1, 1), (hit + 2, 1), (hit + 5, .10), (56, .14), (66, 1)], end)
    v = piece(Vc, (0, 0, 0), math.pi); a = piece(A, (-SQ, 0, 0)); H = v.dimensions.z
    br = add(bpy.data.meshes.new('brick'), 'Ziegel'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(1.0, 2.1, .62), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.035, segments=3, affect='EDGES', profile=.6); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .4], cuts=24, use_grid_fill=True)
    for q in bm.verts:
        n = noise.noise(q.co * 3) * .018 + noise.noise(q.co * 11) * .012; q.co += q.co.normalized() * n
    bm.to_mesh(br.data); bm.free(); m = mat('ziegel', (.34, .085, .04), .92); nt = m.node_tree; B = nt.nodes['Principled BSDF']
    tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 22; nz.inputs['Detail'].default_value = 10; nz.inputs['Roughness'].default_value = .7
    cr_ = nt.nodes.new('ShaderNodeValToRGB'); cr_.color_ramp.elements[0].color = (.10, .018, .010, 1); cr_.color_ramp.elements[1].color = (.27, .058, .030, 1); cr_.color_ramp.elements[0].position = .33; cr_.color_ramp.elements[1].position = .68
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .9; bp.inputs['Distance'].default_value = .03
    L = nt.links.new; L(tc.outputs['Object'], nz.inputs['Vector']); L(nz.outputs['Fac'], cr_.inputs[0]); L(cr_.outputs[0], B.inputs['Base Color']); L(nz.outputs['Fac'], bp.inputs['Height']); L(bp.outputs[0], B.inputs['Normal'])
    br.data.materials.append(m)
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = 'EN PASSANT'; cu.size = .19; cu.space_character = 1.22; cu.extrude = .008; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'
    tx = bpy.data.objects.new('t', cu); bpy.context.scene.collection.objects.link(tx); tx.parent = br
    tx.location = (0, -1.056, 0); tx.rotation_euler = (math.pi / 2, 0, 0); tx.scale = (.62, 1.5, 1); cu.materials.append(mat('farbe', (.85, .8, .7), .7))
    for f in range(1, end + 1):
        t = tm.since(f, hit) if f > hit else 0
        z = .31 + 34 * (1 - ramp(f, 15, hit)) ** 1.3 if f < hit else .31 + abs(math.sin(min(t * 8, math.pi))) * .12
        fall = 1 - ramp(f, 15, hit); pose(br, f, (0, 0, z), (fall * 2.0, fall * -1.4 + .05 * math.sin(min(t * 8, math.pi)), .12 + fall * 2))
        j = ramp(f, 68, 82); w = .05 * math.sin(f * 1.3) * ramp(f, 14, 22) * (f < hit)
        look = ease(ramp(f, 4, 12)); pose(a, f, (lerp(-SQ, 0, ease(j)), 0, max(.62 * ease(ramp(j, .35, 1)), 0) + 1.0 * math.sin(math.pi * j) ), (w, .14 * look * (f < hit) - math.tau * ease(j), 0))
    linear(br, a); show(br, 15, None)
    for f in range(1, hit + 1): pose(v, f, (0, 0, 0), (0, .22 * ease(ramp(f, 12, 22)) * -1 + .03 * math.sin(f * 2.5) * ramp(f, 16, 20), math.pi))
    def vel(p):
        d = V((p.x or .01, p.y, 0)).normalized(); d = (d + V((0, random.gauss(0, .4), 0))).normalized(); return d * random.uniform(3, 7.5) + V((0, 0, random.uniform(.3, 2.8)))
    shatter(v, hit, end, tm, 64, Vc, V((0, 0, H * .6)), vel)
    dust(cam, hit, end, (0, 0, .05), 36, 5, .5, .95, (.5, .36, .29), 2.0, 70, tscale=tm.speed); sparks(hit, end, (0, 0, .1), 40, 7, tscale=tm.speed)
    dust(cam, 82, end, (0, 0, .62), 8, 1.6, .3, .35, (.5, .36, .29), 1.6, 20)
    crowd_jump(cr, hit, tm, end)
    for f in range(1, end + 1):
        s = .01 + (.5 * math.exp(-(f - hit) * .3) if f >= hit else 0) + (.12 * math.exp(-(f - 82) * .5) if f >= 82 else 0)
        k = ease(ramp(f, 1, hit)); m = ease(ramp(f, hit, 64)); e = ease(ramp(f, 66, 84)); u = ease(ramp(f, 12, 18)) * (1 - ease(ramp(f, 21, hit)))
        cam.key(f, (lerp(1.2, .7, k) + 1.5 * m, lerp(-3.2, -2.9, k) - .1 * m - .3 * e, lerp(.5, .3, k) + .35 * m), (lerp(-.7, -.4, k) + .35 * m, 0, .5 + .8 * u + .3 * e), focus=(-.1, -.3, .5), shake=s)
    return go(end)


def yellow(o):
    nt = o.data.materials[0].node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); l = b.inputs['Base Color'].links[0]
    h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Hue'].default_value = .525; h.inputs['Saturation'].default_value = 1.1; h.inputs['Value'].default_value = 1.25
    src = l.from_socket; nt.links.new(src, h.inputs['Color']); nt.links.new(h.outputs[0], b.inputs['Base Color'])


# ------------------------------------------------------------------ Schachmatt
def mate(A, Vc):
    """Die Ente richtet."""
    end = 112; hit = 38
    stage((1, .95, .85), (.5, .7, 1)); cr = crowd(); cam = Cam(30, 2.4)
    tm = Time([(1, 1), (hit + 2, 1), (hit + 5, .12), (66, .16), (78, 1)], end)
    v = piece(Vc, (0, 0, 0), -math.pi / 2); H = v.dimensions.z
    d = prop('rubber_duck_toy', 8.6); lo = min(p.co.z for p in d.data.vertices); yellow(d); d.data.transform(Matrix.Translation((0, 0, -lo)))
    for f in range(1, end + 1):
        t = tm.since(f, hit) if f > hit else 0
        z = 60 * (1 - ramp(f, 20, hit)) ** 1.3 if f < hit else 0
        q = .34 * math.exp(-t * 3.2) * math.cos(t * 13) if f >= hit else -.16 * ramp(f, 22, hit)
        q += .13 * math.exp(-(f - 96) * .22) * math.cos((f - 96) * .9) if f >= 96 else 0
        pose(d, f, (0, .1, z), (0, 0, .12 * math.sin(t * 7) * math.exp(-t * 1.6)), (1 + q * .5, 1 + q * .5, 1 - q))
    linear(d); show(d, 19, None)
    for f in range(1, hit + 1):
        p = ramp(f, 8, 26); pose(v, f, (.012 * math.sin(f * 3.1) * p, 0, 0), (-.03 * math.sin(f * 2.3) * p + .24 * ease(ramp(f, 14, 26)), .035 * math.sin(f * 2.9) * p, -math.pi / 2))
    def vel(p):
        e = V((p.x, p.y, 0)); e = e.normalized() if e.length > .01 else V((1, 0, 0)); e = (e + V((random.gauss(0, .5), random.gauss(0, .5) - .3, 0))).normalized(); return e * random.uniform(4.5, 10) + V((0, 0, random.uniform(.4, 3.4)))
    shatter(v, hit, end, tm, 84, Vc, V((0, 0, H)), vel)
    dust(cam, hit, end, (0, 0, .05), 42, 7.5, .6, 1.25, tscale=tm.speed, life=70, dens=1.9); sparks(hit, end, (0, 0, .15), 90, 11, tscale=tm.speed)
    crowd_jump(cr, hit, tm, end, 3.4)
    for f in range(1, end + 1):
        s = .008 + (.7 * math.exp(-(f - hit) * .26) if f >= hit else 0); k = ease(ramp(f, 1, 26)); m = ease(ramp(f, hit - 6, hit + 6)); g = ease(ramp(f, hit + 6, 104)); u = ease(ramp(f, 14, 24)) * (1 - ease(ramp(f, 29, hit)))
        cam.key(f, (lerp(.9, .55, k) + .7 * m - .9 * g, lerp(-3.3, -2.3, k) - 3.9 * m + 1.0 * g, .32 + .35 * m + .25 * g), (0, 0, .75 + 1.4 * u + .45 * m + .15 * g), focus=(0, -.9 * m, .8 + .6 * m), shake=s)
    return go(end)


# ------------------------------------------------------------------ Umwandlung
def promote(A, Vc):
    """Bauer lädt auf. Dame kommt raus."""
    end = 84; pop = 46
    stage((1, .8, .5), (1, .75, .35)); cr = crowd(); cam = Cam(36, 2.0)
    p = piece(A, (0, 0, 0)); q = piece(Vc, (0, 0, 0)); show(p, None, pop); show(q, pop, None)
    for f in range(1, pop + 1):
        k = ramp(f, 6, pop); pose(p, f, (random.gauss(0, .012) * k, random.gauss(0, .012) * k, .75 * ease(k)), (.10 * math.sin(f * .6) * k, .10 * math.cos(f * .6) * k, 34 * k ** 3), 1 + .12 * math.sin(f * 1.7) * k)
    for f in range(pop, end + 1):
        t = (f - pop) / FPS; land = 66; z = .75 if f < 56 else (.75 * (1 - ramp(f, 56, land) ** 2)); s = 1 + .35 * math.exp(-t * 7) * math.cos(t * 22)
        pose(q, f, (0, 0, z), (0, 0, 9 * (1 - out(ramp(f, pop, 74)))), s)
    linear(p, q)
    gl = mat('strahl', (1, .8, .35), emit=16, ecol=(1, .68, .2)); me = bpy.data.meshes.new('ray'); bm = bmesh.new(); bmesh.ops.create_cone(bm, segments=8, radius1=.006, radius2=.05, depth=5, cap_ends=False); bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, 2.6)); bm.to_mesh(me); bm.free(); me.materials.append(gl)
    for i in range(16):
        r = add(me, 'ray'); r.visible_shadow = False; e = V([random.gauss(0, 1) for _ in range(3)]); e.z = abs(e.z); e = e.to_track_quat('Z', 'Y').to_euler(); f0 = random.randint(14, 38); show(r, f0, pop + 3)
        for f in range(f0, pop + 4): pose(r, f, (0, 0, .75 * ease(ramp(f, 6, pop)) + .35), (e.x + .01 * (f - f0), e.y, e.z + .03 * (f - f0)), (1, 1, out(ramp(f, f0, f0 + 5))))
    g = point((0, 0, 1.2), 0, (1, .72, .3), .3); keyval(g.data, 'energy', [(6, 0), (36, 400), (pop - 1, 1500), (pop, 9000), (pop + 10, 160), (end, 60)])
    g2 = point((0, -1.0, .4), 0, (1, .7, .3), .3); keyval(g2.data, 'energy', [(6, 0), (pop, 500), (pop + 12, 40)])
    sparks(pop, end, (0, 0, 1.1), 130, 8, (1, .7, .2), 55); sparks(12, pop, (0, 0, .4), 40, 2, (1, .7, .2), 45, life=.7)
    dust(cam, 66, end, (0, 0, 0), 20, 3.2, .3, .7, dens=1.6, life=34); tm = Time([(1, 1)], end); crowd_jump(cr, 66, tm, end, 1.8)
    for f in range(1, end + 1):
        s = .008 + .05 * ramp(f, 14, pop) * (f < pop) + (.4 * math.exp(-(f - pop) * .3) if f >= pop else 0) + (.2 * math.exp(-(f - 66) * .4) if f >= 66 else 0)
        a = -1.9 + .9 * ease(ramp(f, 1, end)); R = lerp(3.4, 2.7, ease(ramp(f, 1, pop))) + 1.6 * ease(ramp(f, pop - 2, pop + 6)) - .3 * ease(ramp(f, 66, end)); z = ease(ramp(f, 8, pop)) * .55 - .4 * ease(ramp(f, 56, 68))
        cam.key(f, (math.cos(a) * R, math.sin(a) * R, .42), (0, 0, .55 + z + .34 * ease(ramp(f, pop, pop + 8))), focus=(0, -.2, .6 + z), shake=s)
    return go(end)


SCENES = dict(rook=rook, knight=knight, bishop=bishop, queen=queen, king=king, pawn=pawn, enpassant=enpassant, mate=mate, promote=promote)

def fast(f):
    """In der Zeitlupe braucht es keine Bewegungsunschärfe."""
    return not Time.last or Time.last.speed(f) > .4


def slow(f): return Time.last and max(Time.last.speed(g) for g in (f - 1, f, f + 1)) < .3


if __name__ == '__main__':
    a = [x for x in sys.argv[1:] if not x.startswith('--')]; prev = '--preview' in sys.argv
    s = reset(7)
    end = SCENES[a[0]](a[1], a[2])
    quality(s, *((320, 180, 6) if prev else (960, 540, 9)))
    s.cycles.adaptive_threshold = .15; s.cycles.denoising_prefilter = 'FAST'; s.cycles.denoising_quality = 'FAST'
    os.makedirs(a[3], exist_ok=True)
    fr = [int(end * i / 15) or 1 for i in range(16)] if prev else range(1, end + 1)
    dur = 0
    for f in fr:
        p = f'{a[3]}/{f:04d}.jpg'
        if os.path.exists(p): continue
        # Zwischenbilder berechnet render_all.py: in der Zeitlupe immer, am Schluss nur bei teuren Staubwolken (nie im Sprung auf den Ziegel, das verschmiert)
        if not prev and f % 2 == 0 and f < end and (slow(f) or (dur > 20 and f > end * .6 and not (a[0] == 'enpassant' and 65 < f < 92))): continue
        t0 = time.time()
        s.render.use_motion_blur = fast(f)
        s.frame_set(f); s.render.filepath = os.path.abspath(p); bpy.ops.render.render(write_still=True)
        dur = time.time() - t0; print('FRAME', a[0], f, '/', end, flush=True)
