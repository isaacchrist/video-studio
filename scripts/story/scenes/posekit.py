# Posing and per-shot motion for MPFB people. Plain bpy; MPFB is imported only for "pose" (BVH files),
# so scene builders (via humankit) and render_worker.py can both use it.
#
# Directions are in the armature's own frame: -Y forward, +Z up, +X the person's left.
# Shot motions (story.json "motion": [...]) are keyframed frame by frame before the shot renders and
# undone after it. u = fraction of the shot (0..1). Positions are world metres, angles degrees.
# Set-up (once per shot, before the per-frame ones):
#   {"type": "place", "rig": "Adam", "at": [x, y], "face": 30}      where someone stands this shot
#   {"type": "pose", "rig": "Adam", "bvh": "elvs_what_have_i_done"}  an MPFB pose (data/poses/<name>)
#   {"type": "arms", "rig": "God", "preset": "welcome"}            a humankit ARMS preset, or "dirs": {bone: dir}
#   {"type": "attach", "obj": "Cross", "rig": "Jesus", "bone": "clavicle.R"}  carried prop follows the bone
#   {"type": "halo", "rig": "God", "size": 1.6, "strength": 3}     soft light disc behind someone, faces camera
# Per frame:
#   {"type": "walk", "rig": "God", "from": [x, y], "to": [x, y], "span": [0, 1]}  procedural gait along a line
#   {"type": "reach", "rig": "God", "side": "R", "target": [x,y,z] | {"rig": "Adam", "bone": "shoulder01.L"},
#        "hand": [dx,dy,dz], "span": [0.1, 0.4], "back": [0.8, 1], "palm": <target>}  hand goes to a point (and back);
#        palm: the palm turns to face that target (a hand on the head, not a wave)
#        or "path": [[u, [x,y,z]], ...] instead of target: the hand travels through points (a gavel strike)
#   {"type": "hold", "obj": "Lemon", "rig": "Adam", "side": "R", "offset": [0, 0, 0.05], "from": 0.4}  object in the hand
#   {"type": "shake" | "nod", "rig": "Man", "span": [0.3, 0.8], "times": 2, "deg": 18}  head says no / yes
#   {"type": "move", "obj": "Stone", "keys": [[0, [x,y,z], [rx,ry,rz]], [1, ...]]}  keyframed object (or rig)
#   {"type": "mould", "god": "God", "man": "Man", "release": [0.45, 0.85]}
#       God's hands cup the man's head and work it like clay; with release, between those fractions
#       of the shot the hands come down and open.
#   {"type": "puppet", "man": "Man", "strings": true, "period": 1.3}
#       the man hangs on marionette strings: wrists are jerked up in turn, forearms and hands dangle,
#       the head is pulled side to side. Strings are real thin cylinders straight up from head,
#       shoulders and wrists, so they move with the body.
#   {"type": "fleshy", "keys": [[0, 0], [0.6, 1]]}
#       clay (0) to flesh (1) over the shot; read by materials through the scene property "fleshy".
import bpy, math
from mathutils import Vector

STRING_POINTS = [("head", "tail"), ("upperarm01.L", "head"), ("upperarm01.R", "head"), ("wrist.L", "tail"), ("wrist.R", "tail")]


def aim(rig, directions):
    """Point bones along directions (armature frame). Parents first. Absolute: the result does not
    depend on the bones' current direction, only their twist does (reset first for repeatable poses)."""
    order = [b.name for b in rig.data.bones]
    for name in sorted(directions, key=order.index):
        pb = rig.pose.bones[name]
        bpy.context.view_layer.update()
        cur = pb.matrix.copy()
        want = Vector(directions[name]).normalized()
        q = cur.col[1].xyz.normalized().rotation_difference(want)
        new = (q.to_matrix() @ cur.to_3x3()).to_4x4()
        new.translation = cur.translation
        pb.matrix = new
    bpy.context.view_layer.update()


def _dir(rig, v):
    return (rig.matrix_world.inverted().to_3x3() @ Vector(v)).normalized()


def frame_of(rig):
    """World vectors of the person's left, forward and up."""
    m = rig.matrix_world.to_3x3()
    return (m @ Vector((1, 0, 0))).normalized(), (m @ Vector((0, -1, 0))).normalized(), Vector((0, 0, 1))


def bone_world(rig, bone, end="head"):
    bpy.context.view_layer.update()
    pb = rig.pose.bones[bone]
    return rig.matrix_world @ (pb.head if end == "head" else pb.tail)


def reach(rig, side, wrist, pole, hand=None):
    """Two-bone IK. Put the wrist of arm side ('L' or 'R') at world point wrist, the elbow bent toward
    world direction pole; hand = world direction from wrist to fingers."""
    s = side
    bpy.context.view_layer.update()
    pb = rig.pose.bones
    S = pb[f"upperarm01.{s}"].head.copy()
    a = pb[f"upperarm01.{s}"].bone.length + pb[f"upperarm02.{s}"].bone.length
    b = pb[f"lowerarm01.{s}"].bone.length + pb[f"lowerarm02.{s}"].bone.length
    W = rig.matrix_world.inverted() @ Vector(wrist)
    d = W - S
    L = min(max(d.length, abs(a - b) + 1e-3), a + b - 1e-3)
    dn = d.normalized()
    x = (a * a - b * b + L * L) / (2 * L)
    h = math.sqrt(max(a * a - x * x, 0.0))
    P = _dir(rig, pole)
    P = (P - dn * P.dot(dn))
    P = P.normalized() if P.length > 1e-6 else Vector((0, 0, -1))
    E = S + dn * x + P * h
    up, lo = (E - S).normalized(), (S + dn * L - E).normalized()
    aim(rig, {f"upperarm01.{s}": up, f"upperarm02.{s}": up, f"lowerarm01.{s}": lo, f"lowerarm02.{s}": lo})
    if hand is not None:
        aim_hand(rig, s, _dir(rig, hand))


def aim_hand(rig, side, want):
    """Turn the wrist so the hand itself (wrist to middle knuckle, not the short wrist bone) points along want."""
    bpy.context.view_layer.update()
    pb = rig.pose.bones[f"wrist.{side}"]
    knuckle = rig.pose.bones.get(f"finger3-1.{side}") or rig.pose.bones[f"metacarpal3.{side}"]
    cur = pb.matrix.copy()
    v = (knuckle.head - pb.head).normalized()
    q = v.rotation_difference(want.normalized())
    new = (q.to_matrix() @ cur.to_3x3()).to_4x4()
    new.translation = cur.translation
    pb.matrix = new
    bpy.context.view_layer.update()


def palm_normal(rig, side):
    """World direction the palm faces (wrist to knuckles is the hand's axis)."""
    w = bone_world(rig, f"wrist.{side}")
    k = bone_world(rig, f"finger3-1.{side}")
    i2, i5 = bone_world(rig, f"finger2-1.{side}"), bone_world(rig, f"finger5-1.{side}")
    hd = (k - w).normalized()
    n = (i2 - i5).cross(hd).normalized()
    return (n if side == "R" else -n), hd, w + (k - w) * 0.55


def roll_palm(rig, side, toward):
    """Turn the hand about its own axis so the palm faces the world point toward."""
    from mathutils import Matrix
    pn, hd, pc = palm_normal(rig, side)
    want = Vector(toward) - pc
    want = want - hd * want.dot(hd)
    cur = pn - hd * pn.dot(hd)
    if want.length < 1e-6 or cur.length < 1e-6:
        return
    want.normalize()
    cur.normalize()
    ang = math.atan2(cur.cross(want).dot(hd), cur.dot(want))
    inv = rig.matrix_world.inverted()
    axis = (inv.to_3x3() @ hd).normalized()
    pb = rig.pose.bones[f"wrist.{side}"]
    h = pb.head.copy()
    pb.matrix = Matrix.Translation(h) @ Matrix.Rotation(ang, 4, axis) @ Matrix.Translation(-h) @ pb.matrix
    bpy.context.view_layer.update()


# ---- per-shot animation -------------------------------------------------------------------------

def _smooth(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def _lerp(a, b, t):
    return a + (b - a) * t


def _keys(keys, u):
    keys = sorted(keys)
    if u <= keys[0][0]:
        return keys[0][1]
    for (u0, v0), (u1, v1) in zip(keys, keys[1:]):
        if u <= u1:
            return _lerp(v0, v1, _smooth((u - u0) / max(u1 - u0, 1e-6)))
    return keys[-1][1]


def _head_center(man):
    h0, h1 = bone_world(man, "head", "head"), bone_world(man, "head", "tail")
    return h0 + (h1 - h0) * 0.42


def mould(god, man, t, u, release=None):
    """God's palms rest on the sides of the man's head and smooth it like clay: each palm slides slowly
    over the surface (staying on it), turned to face the head; with release the hands come away."""
    left, fwd, up = frame_of(man)
    c = _head_center(man) - fwd * 0.02 + up * 0.02
    gl, gf, gu = frame_of(god)
    rel = _smooth((u - release[0]) / (release[1] - release[0])) if release else 0.0
    for gside, sign in (("L", 1), ("R", -1)):
        mside = "R" if (gf.dot(fwd) < 0) == (sign > 0) else "L"  # facing him: God's left hand on his right shoulder
        sh = bone_world(man, f"upperarm01.{mside}")
        out = (sh - _head_center(man)).normalized()
        out = (out - up * out.dot(up)).normalized()
        ph = t * 2 * math.pi * 0.5 + (0 if sign > 0 else 2.0)
        slide = 0.5 + 0.5 * math.sin(ph)  # palm strokes from the neck out over the shoulder
        contact = sh - out * (0.10 - 0.09 * slide) + up * (0.055 - 0.01 * slide) + fwd * 0.01
        hand_dir = (out * 0.75 - up * 0.25 + fwd * 0.15).normalized()
        w_on = contact + up * 0.03 - hand_dir * 0.07
        shoulder = bone_world(god, f"upperarm01.{gside}")
        w_off = shoulder + gf * 0.2 + gu * -0.5 + gl * (0.08 * sign)
        hand_off = (gf * 0.6 - gu * 0.6 + gl * (0.1 * sign)).normalized()
        w = w_on.lerp(w_off, rel)
        hd = hand_dir.lerp(hand_off, rel).normalized()
        pole = (gl * sign * 1.0 + gu * -0.8 + gf * -0.2)
        reach(god, gside, w, pole, hand=hd)
        if rel < 0.5:
            roll_palm(god, gside, contact - up * 0.3)


def _lift(p):
    """One marionette jerk over a cycle position p in [0,1): snap up, hang, drop with a small bounce."""
    if p < 0.18:
        return math.sin(p / 0.18 * math.pi / 2)
    if p < 0.42:
        return 1.0 - 0.06 * math.sin((p - 0.18) / 0.24 * math.pi)
    if p < 0.62:
        x = (p - 0.42) / 0.20
        return 1.0 - x * x
    if p < 0.80:
        return 0.12 * math.sin((p - 0.62) / 0.18 * math.pi)
    return 0.0


def puppet(man, t, period=1.3):
    left, fwd, up = frame_of(man)
    lifts = {}
    for side, sign, phase in (("L", 1, 0.0), ("R", -1, 0.5)):
        lift = _lift((t / period + phase) % 1.0)
        lifts[side] = lift
        sv = left * sign
        S = bone_world(man, f"upperarm01.{side}")
        # rest: hanging nearly straight, a little out and forward (above the clay); high: wrist pulled up in
        # front of the shoulder, elbow forward and low, hand dangling from the string
        rest = S + sv * 0.13 + fwd * 0.08 - up * 0.49
        high = S + sv * 0.15 + fwd * 0.17 + up * 0.17
        w = rest.lerp(high, lift) + sv * (0.10 * math.sin(math.pi * lift))
        hand = (-up + fwd * (0.15 + 0.2 * lift) + sv * 0.05).normalized()
        pole = sv * (0.7 - 0.3 * lift) + fwd * (0.25 + 0.5 * lift) - up * 0.6
        reach(man, side, w, pole, hand=hand)
    tilt = lifts["L"] - lifts["R"]
    hd = (up + left * (0.16 * tilt) + fwd * 0.06).normalized()
    aim(man, {"head": _dir(man, hd)})
    return lifts


def string_mat():
    m = bpy.data.materials.get("puppet_string")
    if m:
        return m
    m = bpy.data.materials.new("puppet_string")
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0.92, 0.92, 0.9, 1)
    b.inputs["Roughness"].default_value = 0.5
    for k in ("Emission Color", "Emission"):
        if k in b.inputs:
            b.inputs[k].default_value = (1, 1, 1, 1)
            break
    if "Emission Strength" in b.inputs:
        b.inputs["Emission Strength"].default_value = 0.35
    return m


def make_strings(scene, man, length=6.0, radius=0.0032):
    objs = []
    for bone, end in STRING_POINTS:
        me = bpy.data.meshes.new("String")
        verts, faces, segs = [], [], 8
        for z in (0.0, length):
            for i in range(segs):
                a = 2 * math.pi * i / segs
                verts.append((radius * math.cos(a), radius * math.sin(a), z))
        for i in range(segs):
            j = (i + 1) % segs
            faces.append((i, j, segs + j, segs + i))
        me.from_pydata(verts, [], faces)
        for p in me.polygons:
            p.use_smooth = True
        me.materials.append(string_mat())
        o = bpy.data.objects.new(f"String.{bone}", me)
        scene.collection.objects.link(o)
        objs.append((o, bone, end))
    return objs


BODY = ["root", "spine01", "spine02", "spine03", "neck01", "head"] + [
    f"{b}.{side}" for side in "LR" for b in ("upperarm01", "upperarm02", "lowerarm01", "lowerarm02", "wrist",
                                             "upperleg01", "upperleg02", "lowerleg01", "lowerleg02", "foot")]


def _key_bones(rig, frame):
    for n in BODY:
        pb = rig.pose.bones.get(n)
        if pb is None:
            continue
        path = {"QUATERNION": "rotation_quaternion", "AXIS_ANGLE": "rotation_axis_angle"}.get(pb.rotation_mode, "rotation_euler")
        pb.keyframe_insert(path, frame=frame)


def _span(u, span):
    if not span:
        return 1.0
    return _smooth((u - span[0]) / max(span[1] - span[0], 1e-6))


def _target(t):
    if isinstance(t, dict) and "obj" in t:
        return bpy.data.objects[t["obj"]].matrix_world.translation + Vector(t.get("offset", (0, 0, 0)))
    if isinstance(t, dict):
        r = bpy.data.objects[t["rig"]]
        p = bone_world(r, t.get("bone", "head"), t.get("end", "head"))
        return p + Vector(t.get("offset", (0, 0, 0)))
    if isinstance(t, str):
        return bpy.data.objects[t].matrix_world.translation.copy()
    return Vector(t)


def _palm(rig, side):
    w = bone_world(rig, f"wrist.{side}")
    k = bone_world(rig, f"finger3-1.{side}") if rig.pose.bones.get(f"finger3-1.{side}") else bone_world(rig, f"wrist.{side}", "tail")
    return w + (k - w) * 0.7


def walk(rig, t, u, sp, base_z):
    """Move along from->to during span, facing the way, with a simple gait (robes hide most of the legs)."""
    a, b = Vector((*sp["from"], 0)), Vector((*sp["to"], 0))
    k = _span(u, sp.get("span", [0, 1])) if sp.get("ease", True) else min(max((u - sp.get("span", [0, 1])[0]) / max(sp.get("span", [0, 1])[1] - sp.get("span", [0, 1])[0], 1e-6), 0), 1)
    p = a.lerp(b, k)
    d = (b - a).normalized()
    rig.location = (p.x, p.y, base_z)
    rig.rotation_euler = (0, 0, math.atan2(d.x, -d.y))
    moving = 0.0 < k < 1.0 or sp.get("in_place")
    dist = (b - a).length * k if not sp.get("in_place") else t * 1.1
    ph = dist / 0.72 * 2 * math.pi
    amp = 1.0 if moving else 0.0
    dirs = {}
    for side, sg in (("L", 1), ("R", -1)):
        sw = math.sin(ph) * sg * amp
        bend = max(0.0, math.sin(ph + math.pi / 2 * sg)) * amp
        leg = Vector((0.04 * sg, -0.42 * sw, -1)).normalized()
        shin = (leg + Vector((0, 0.55 * bend, 0))).normalized()
        dirs[f"upperleg01.{side}"] = leg
        dirs[f"upperleg02.{side}"] = leg
        dirs[f"lowerleg01.{side}"] = shin
        dirs[f"lowerleg02.{side}"] = shin
        dirs[f"foot.{side}"] = Vector((0, -1, -0.35 + 0.3 * bend))
        if not sp.get("arms_free"):
            arm = Vector((0.13 * sg, 0.3 * sw, -1)).normalized()
            dirs[f"upperarm01.{side}"] = arm
            dirs[f"upperarm02.{side}"] = arm
            fore = (arm + Vector((0, -0.25 - 0.15 * max(0, -sw), 0))).normalized()
            dirs[f"lowerarm01.{side}"] = fore
            dirs[f"lowerarm02.{side}"] = fore
    aim(rig, dirs)
    rig.location.z = base_z + 0.012 * abs(math.cos(ph)) * amp


def make_halo(scene, size=1.6, strength=3.0, color=(1.0, 0.95, 0.85)):
    """A soft glowing disc (emission with radial falloff, transparent edges)."""
    me = bpy.data.meshes.new("Halo")
    h = size / 2
    me.from_pydata([(-h, -h, 0), (h, -h, 0), (h, h, 0), (-h, h, 0)], [], [(0, 1, 2, 3)])
    me.uv_layers.new()
    for i, uv in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        me.uv_layers[0].data[i].uv = uv
    m = bpy.data.materials.new("Halo")
    m.use_nodes = True
    if hasattr(m, "surface_render_method"):
        m.surface_render_method = "BLENDED"
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    grad = nt.nodes.new("ShaderNodeTexGradient")
    grad.gradient_type = "SPHERICAL"
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Location"].default_value = (0.5, 0.5, 0)  # gradient centre at UV (0.5, 0.5)
    mp.inputs["Scale"].default_value = (0.5, 0.5, 1)  # TEXTURE mapping divides: UV-0.5 scaled to -1..1
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    # spherical gradient is 1 at the origin: shift so the origin is the quad centre
    mp.vector_type = "TEXTURE"
    nt.links.new(mp.outputs["Vector"], grad.inputs["Vector"])
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 2.2
    nt.links.new(grad.outputs["Fac"], pw.inputs[0])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1)
    em.inputs["Strength"].default_value = strength
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(pw.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    me.materials.append(m)
    o = bpy.data.objects.new("Halo", me)
    scene.collection.objects.link(o)
    o.visible_shadow = False
    return o


class Motion:
    """Keyframes a shot's motions. Call bake(n, fps) before rendering and clear() after."""

    def __init__(self, scene, specs):
        self.scene, self.specs = scene, specs or []
        self.rigs = {}
        for sp in self.specs:
            for k in ("god", "man", "rig"):
                if k in sp and bpy.data.objects.get(sp[k]) and bpy.data.objects[sp[k]].type == "ARMATURE":
                    self.rigs[sp[k]] = bpy.data.objects[sp[k]]
        self.orig = {r.name: {pb.name: pb.matrix_basis.copy() for pb in r.pose.bones} for r in self.rigs.values()}
        self.orig_obj = {}
        for sp in self.specs:
            for k in ("rig", "obj"):
                o = bpy.data.objects.get(sp.get(k, ""))
                if o is not None and o.name not in self.orig_obj:
                    self.orig_obj[o.name] = (o.matrix_world.copy(), o.parent, o.parent_type, o.parent_bone, o.hide_render)
        self.base = {}
        self.strings, self.made, self.halos = [], [], []

    def _reset(self):
        for name, bones in self.base.items():
            r = self.rigs[name]
            for bn, mb in bones.items():
                r.pose.bones[bn].matrix_basis = mb
        bpy.context.view_layer.update()

    def _setup(self):
        sc = self.scene
        for sp in self.specs:
            ty = sp["type"]
            if ty == "place":
                r = bpy.data.objects[sp["rig"]]
                r.location.x, r.location.y = sp["at"][0], sp["at"][1]
                if len(sp["at"]) > 2:
                    r.location.z = sp["at"][2]
                if "face" in sp:
                    r.rotation_euler = (0, 0, math.radians(sp["face"]))
            elif ty == "pose":
                from bl_ext.user_default.mpfb.services import AnimationService
                import glob
                from pathlib import Path
                hits = glob.glob(str(Path.home() / ".config/blender/5.2/extensions/.user/user_default/mpfb/data/poses" / sp["bvh"] / "*.bvh"))
                AnimationService.import_bvh_file_as_pose(bpy.data.objects[sp["rig"]], hits[0])
            elif ty == "arms":
                r = bpy.data.objects[sp["rig"]]
                dirs = sp.get("dirs")
                if dirs is None:
                    from humankit import ARMS
                    dirs = ARMS[sp["preset"]]
                aim(r, dirs)
            elif ty == "puppet" and sp.get("strings", True):
                self.strings = make_strings(sc, bpy.data.objects[sp["man"]])
                self.made += [o for o, _, _ in self.strings]
            elif ty == "halo":
                h = make_halo(sc, sp.get("size", 1.6), sp.get("strength", 3.0))
                c = h.constraints.new("TRACK_TO")
                c.target, c.track_axis, c.up_axis = sc.camera, "TRACK_Z", "UP_Y"
                self.halos.append((h, sp))
                self.made.append(h)
        bpy.context.view_layer.update()
        for sp in self.specs:  # attach after place/pose so the prop keeps its set position relative to the bone
            if sp["type"] == "attach":
                o, r = bpy.data.objects[sp["obj"]], bpy.data.objects[sp["rig"]]
                mw = o.matrix_world.copy()
                o.parent, o.parent_type, o.parent_bone = r, "BONE", sp["bone"]
                bpy.context.view_layer.update()
                o.matrix_world = mw
        bpy.context.view_layer.update()
        self.base = {r.name: {pb.name: pb.matrix_basis.copy() for pb in r.pose.bones} for r in self.rigs.values()}
        self.base_z = {r.name: r.location.z for r in self.rigs.values()}

    def bake(self, n, fps):
        sc = self.scene
        self._setup()
        moved_rigs = {sp["rig"] for sp in self.specs if sp["type"] in ("walk", "move") and sp.get("rig")} | \
                     {sp["obj"] for sp in self.specs if sp["type"] == "move" and bpy.data.objects[sp["obj"]].type == "ARMATURE"}
        for f in range(1, n + 1):
            sc.frame_set(f)
            self._reset()
            t, u = (f - 1) / fps, (f - 1) / max(n - 1, 1)
            for sp in self.specs:  # who moves first, then who touches them, then what they hold
                ty = sp["type"]
                if ty == "walk":
                    r = self.rigs[sp["rig"]]
                    walk(r, t, u, sp, self.base_z[r.name])
                elif ty == "move":
                    o = bpy.data.objects[sp["obj"]]
                    ks = sp["keys"]
                    loc = [_keys([[k[0], k[1][i]] for k in ks], u) for i in range(3)]
                    o.location = loc
                    if len(ks[0]) > 2:
                        o.rotation_euler = [math.radians(_keys([[k[0], k[2][i]] for k in ks], u)) for i in range(3)]
                    o.keyframe_insert("location", frame=f)
                    o.keyframe_insert("rotation_euler", frame=f)
                elif ty == "puppet":
                    puppet(bpy.data.objects[sp["man"]], t, sp.get("period", 1.3))
                elif ty == "fleshy":
                    sc["fleshy"] = float(_keys(sp["keys"], u))
                    sc.keyframe_insert('["fleshy"]', frame=f)
            for sp in self.specs:
                ty = sp["type"]
                if ty == "mould":
                    mould(bpy.data.objects[sp["god"]], bpy.data.objects[sp["man"]], t, u, sp.get("release"))
                elif ty == "reach":
                    r = self.rigs[sp["rig"]]
                    k = _span(u, sp.get("span"))
                    if sp.get("back"):
                        k *= 1 - _span(u, sp["back"])
                    if k <= 1e-3:
                        continue
                    side = sp.get("side", "R")
                    left, fwd, up = frame_of(r)
                    sg = 1 if side == "L" else -1
                    sh = bone_world(r, f"upperarm01.{side}")
                    rest = sh + left * (0.12 * sg) + fwd * 0.05 - up * 0.5
                    if sp.get("path"):  # [[u, [x, y, z]], ...] the hand travels through these points
                        pts = sp["path"]
                        tgt = Vector([_keys([[q[0], q[1][i]] for q in pts], u) for i in range(3)])
                    else:
                        tgt = _target(sp["target"])
                    hand = Vector(sp["hand"]) if sp.get("hand") else (tgt - sh).normalized()
                    w = tgt - hand.normalized() * 0.09
                    pole = left * sg * 0.6 - up * 0.8 - fwd * 0.2
                    reach(r, side, rest.lerp(w, k), pole, hand=hand)
                    if sp.get("palm") and k > 0.3:  # turn the palm onto what it touches (a head, a shoulder)
                        roll_palm(r, side, _target(sp["palm"]))
            for sp in self.specs:
                if sp["type"] in ("shake", "nod"):
                    r = self.rigs[sp["rig"]]
                    a, b = sp.get("span", [0, 1])
                    if a <= u <= b:
                        x = (u - a) / max(b - a, 1e-6)
                        ang = math.radians(sp.get("deg", 18)) * math.sin(2 * math.pi * sp.get("times", 2) * x) * math.sin(math.pi * x)
                        pb = r.pose.bones["head"]
                        bpy.context.view_layer.update()
                        from mathutils import Matrix
                        pb.matrix = pb.matrix @ Matrix.Rotation(ang, 4, "Y" if sp["type"] == "shake" else "X")
                        bpy.context.view_layer.update()
            for sp in self.specs:
                if sp["type"] == "hold":
                    r = self.rigs[sp["rig"]]
                    o = bpy.data.objects[sp["obj"]]
                    if u >= sp.get("from", 0.0):
                        o.location = _palm(r, sp.get("side", "R")) + Vector(sp.get("offset", (0, 0, 0.04)))
                    else:
                        o.matrix_world = self.orig_obj[o.name][0]
                    o.keyframe_insert("location", frame=f)
            for rn, r in self.rigs.items():
                _key_bones(r, f)
                if rn in moved_rigs:
                    r.keyframe_insert("location", frame=f)
                    r.keyframe_insert("rotation_euler", frame=f)
            for o, bone, end in self.strings:
                man = bpy.data.objects[[sp for sp in self.specs if sp["type"] == "puppet"][0]["man"]]
                o.location = bone_world(man, bone, end)
                o.keyframe_insert("location", frame=f)
            for h, sp in self.halos:
                r = bpy.data.objects[sp["rig"]]
                left, fwd, up = frame_of(r)
                h.location = bone_world(r, "spine01", "tail") - fwd * 0.25 + up * sp.get("lift", 0.0)
                h.keyframe_insert("location", frame=f)
        sc.frame_set(1)

    def clear(self):
        for r in self.rigs.values():
            if r.animation_data:
                r.animation_data_clear()
        if self.scene.animation_data:
            self.scene.animation_data_clear()
        for name, (mw, par, ptype, pbone, hid) in self.orig_obj.items():
            o = bpy.data.objects[name]
            if o.animation_data:
                o.animation_data_clear()
            o.parent, o.parent_type, o.parent_bone = par, ptype, pbone
            o.matrix_world = mw
            o.hide_render = hid
        for name, bones in self.orig.items():
            r = self.rigs[name]
            for bn, mb in bones.items():
                r.pose.bones[bn].matrix_basis = mb
        bpy.context.view_layer.update()
        for o in self.made:
            bpy.data.objects.remove(o)
