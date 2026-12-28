# Look test: the Eden set with real scanned plants (Poly Haven) and MPFB people.
#   blender -b -P scripts/story/scenes/garden_real.py -- <out.blend>
# The man stands in a clay mound at (-0.3, 0), God faces him at (0.34, 0.12); the forbidden tree is at (1.4, 2.2).
import bpy, sys, math, random
from pathlib import Path
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from setkit import ph_instance, ph_scatter, ph_material, ph_sky, color_grade, quality  # noqa: E402
from humankit import human, CAST, ARMS  # noqa: E402

OUT = sys.argv[sys.argv.index("--") + 1]
random.seed(7)
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
scene = bpy.context.scene
ox = 0.0


def plane(name, size, loc, cuts, mat, bumps=0.0, noise=6.0):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=cuts, y_subdivisions=cuts, size=size, location=loc)
    g = bpy.context.object
    g.name = name
    if bumps:
        tex = bpy.data.textures.new(name + "_n", "CLOUDS")
        tex.noise_scale = noise
        d = g.modifiers.new("bumps", "DISPLACE")
        d.texture, d.strength, d.mid_level = tex, bumps, 0.5
        bpy.ops.object.modifier_apply(modifier="bumps")
    for p in g.data.polygons:
        p.use_smooth = True
    g.data.materials.append(mat)
    return g


# Ground: a scanned leafy-grass texture under a dense lawn where the camera looks, a sparser meadow around it
near = plane("patch", 26, (ox, 3, 0), 90, ph_material("leafy_grass", scale=26, name="lawn_near"))
far = plane("field", 160, (ox, 30, -0.03), 80, ph_material("leafy_grass", scale=120, name="lawn_far"), bumps=0.6, noise=12)
def greener(m, hue=0.6, sat=1.15, val=0.8):
    """Push a ground texture from straw toward fresh green."""
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    if not bsdf.inputs["Base Color"].links:
        return
    src = bsdf.inputs["Base Color"].links[0].from_socket
    hs = nt.nodes.new("ShaderNodeHueSaturation")
    hs.inputs["Hue"].default_value, hs.inputs["Saturation"].default_value, hs.inputs["Value"].default_value = hue, sat, val
    nt.links.new(src, hs.inputs["Color"])
    nt.links.new(hs.outputs["Color"], bsdf.inputs["Base Color"])


greener(near.data.materials[0])
greener(far.data.materials[0])
ph_scatter(near, "grass_medium_01", 40000, seed=2, lod=1, size=1.8)
ph_scatter(near, "grass_medium_02", 14000, seed=3, lod=1, size=1.6)
ph_scatter(near, "dandelion_01", 1400, seed=4, lod=1, size=1.0)
ph_scatter(near, "flower_gazania", 700, seed=5, lod=1, size=0.9)
ph_scatter(far, "grass_medium_02", 40000, seed=6, lod=2, size=2.2)
ph_scatter(far, "grass_medium_01", 24000, seed=7, lod=2, size=2.0)

# Trees: the forbidden tree near the people, a grove around, one great flowering tree behind
ftree = ph_instance(scene, "tree_small_02", (ox + 1.4, 2.2, 0), rot_z=30, scale=1.0, name="forbidden_tree")


def canopy_box(inst):
    """World bounding box of a collection instance's geometry."""
    from mathutils import Vector
    pts = []
    for o in inst.instance_collection.all_objects:
        if o.type == "MESH":
            pts += [inst.matrix_world @ (o.matrix_world @ Vector(c)) for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


# Lemons in the forbidden tree (the reference's fruit), one within reach ("Fruit") for the man to pick
bpy.context.view_layer.update()
lo, hi = canopy_box(ftree)
cx, cy = (lo.x + hi.x) / 2, (lo.y + hi.y) / 2
rx, ry, h = (hi.x - lo.x) / 2, (hi.y - lo.y) / 2, hi.z - lo.z
print("forbidden tree box", tuple(round(v, 2) for v in lo), tuple(round(v, 2) for v in hi))
# hang every lemon just under a real leaf of the tree (a box around the canopy left some floating in the air)
leaf_pts = []
for o in ftree.instance_collection.all_objects:
    if o.type == "MESH":
        mw = ftree.matrix_world @ o.matrix_world
        leaf_pts += [mw @ v.co for v in o.data.vertices]
leaf_pts = [p for p in leaf_pts if p.z > lo.z + h * 0.35]
for i in range(110):  # full of fruit, so it reads as THE tree among the others
    p = random.choice(leaf_pts)
    ph_instance(scene, "lemon", (p.x, p.y, p.z - 0.06), rot_z=random.uniform(0, 360),
                scale=random.uniform(1.25, 1.6), name=f"lemon{i}")
# a warm light picks the tree out, and flowers ring its foot
_tl = bpy.data.lights.new("TreeLight", "SPOT")
_tl.energy, _tl.spot_size, _tl.spot_blend, _tl.color = 900, math.radians(38), 0.6, (1.0, 0.93, 0.75)
_to = bpy.data.objects.new("TreeLight", _tl)
scene.collection.objects.link(_to)
_to.location = (cx - 1.5, cy - 3.0, hi.z + 3.5)
_d = Vector((cx, cy, lo.z + h * 0.6)) - _to.location
_to.rotation_euler = _d.to_track_quat("-Z", "Y").to_euler()
for i in range(40):
    a = random.uniform(0, 2 * math.pi)
    rr = random.uniform(0.9, 2.2)
    ph_instance(scene, random.choice(["flower_gazania", "dandelion_01"]), (cx + rr * math.cos(a), cy + rr * math.sin(a), 0),
                rot_z=random.uniform(0, 360), scale=random.uniform(1.0, 1.4), lod=1, name=f"treeflower{i}")
_want = Vector((cx - rx * 0.62, cy - ry * 0.55, 1.95))
_low = [p for p in leaf_pts if 1.6 < p.z < 2.3 and math.hypot(p.x - cx, p.y - cy) > 0.9 and p.y < cy - 0.3] or leaf_pts  # outer, low leaves on the camera side
_hang = min(_low, key=lambda p: p.z + 0.15 * (p - _want).length)  # the lowest outer leaf, near the people
FRUIT_AT = (_hang.x, _hang.y, _hang.z - 0.16)  # within reach, hanging under its branch
print("fruit at", tuple(round(v, 2) for v in FRUIT_AT))
ph_instance(scene, "lemon", FRUIT_AT, rot_z=20, scale=1.15, name="Fruit")
ph_instance(scene, "jacaranda_tree", (ox - 14, 34, 0), rot_z=10, scale=0.9, lod=2, name="great_tree")
grove = [(-7, 9), (6.5, 11), (-13, 17), (12, 19), (2, 22), (-21, 9), (19, 7), (-4, 28), (9, 30), (24, 22), (-28, 20)]
for i, (x, y) in enumerate(grove):
    kind = random.choice(["island_tree_01", "island_tree_02"])
    ph_instance(scene, kind, (ox + x, y, 0), rot_z=random.uniform(0, 360), scale=random.uniform(1.6, 2.4), lod=1, name=f"tree{i}")
for i in range(26):  # shrubs only behind the people, never between them and the cameras
    a = random.uniform(math.radians(15), math.radians(165))
    r = random.uniform(4.0, 12)
    ph_instance(scene, random.choice(["shrub_01", "shrub_02"]), (ox + r * math.cos(a), 2 + r * math.sin(a), 0),
                rot_z=random.uniform(0, 360), scale=random.uniform(2.0, 3.5), lod=1, name=f"shrub{i}")
ph_instance(scene, "boulder_01", (ox - 2.6, 3.4, -0.1), rot_z=40, scale=0.8, lod=1)

# People. The man God shapes ("Man") stands in a mound of clay at M; God faces him at G with his hands
# on the man's head. Both turn a little toward the camera side (-Y). Adam (clothed) is for later shots.
M, G = (ox - 0.30, 0.0), (ox + 0.34, 0.12)


def face(a, b, turn):
    """rot_z (deg) for someone at a looking at b, turned `turn` degrees toward -Y."""
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    ang += math.radians(turn) * (1 if math.cos(ang) < 0 else -1)
    f = (math.cos(ang), math.sin(ang))
    return math.degrees(math.atan2(f[0], -f[1]))


human("God", G, face(G, M, 20), CAST["god"], bones=ARMS["shape"])
man = human("Man", M, face(M, G, 25), CAST["man"], bones=ARMS["down"])
human("Adam", (ox + 0.5, 0.0), -60, CAST["adam"])


def mound(rig, name="ClayMound", waist=0.24, rgb=(0.20, 0.11, 0.06)):
    """A heap of wet clay the man rises out of, from the ground up to his waist (root bone + waist m)."""
    import bmesh
    from mathutils import Vector
    root = rig.matrix_world @ rig.pose.bones["root"].head
    top = root.z + waist
    prof = [(0.0, 0.66), (0.15, 0.58), (0.35, 0.47), (0.55, 0.37), (0.75, 0.29), (0.92, 0.235), (top - 0.1, 0.2),
            (top - 0.02, 0.18), (top, 0.17), (top + 0.01, 0.12), (top + 0.02, 0.0)]
    seg = 56
    bm = bmesh.new()
    rings = []
    for z, r in prof:
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            ring.append(bm.verts.new((r * math.cos(a), r * 0.8 * math.sin(a), z)))
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    o.location = (root.x, root.y, 0)
    o.rotation_euler = (0, 0, rig.rotation_euler.z)
    sub = o.modifiers.new("sub", "SUBSURF")
    sub.levels = sub.render_levels = 2
    tex = bpy.data.textures.new(name + "_lumps", "CLOUDS")
    tex.noise_scale = 0.12
    d = o.modifiers.new("lumps", "DISPLACE")
    d.texture, d.strength, d.mid_level = tex, 0.05, 0.5
    for p in me.polygons:
        p.use_smooth = True
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.55
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 25.0
    noise.inputs["Detail"].default_value = 12.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (rgb[0] * 0.6, rgb[1] * 0.6, rgb[2] * 0.6, 1)
    ramp.color_ramp.elements[1].color = (rgb[0] * 1.3, rgb[1] * 1.25, rgb[2] * 1.2, 1)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.5
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    me.materials.append(m)
    return o


mound(man)
scene["fleshy"] = 1.0

# A handful of clay God holds at the end ("before you ever touched the clay"), parked out of sight
import bmesh as _bm
_b = _bm.new()
_bm.ops.create_icosphere(_b, subdivisions=4, radius=0.085)
_me = bpy.data.meshes.new("ClayLump")
_b.to_mesh(_me)
_b.free()
lump = bpy.data.objects.new("ClayLump", _me)
scene.collection.objects.link(lump)
lump.location = (0, -50, -5)
lump.scale = (1.0, 0.85, 0.8)
_t = bpy.data.textures.new("lump_n", "CLOUDS")
_t.noise_scale = 0.05
_d = lump.modifiers.new("lumps", "DISPLACE")
_d.texture, _d.strength = _t, 0.02
for _p in _me.polygons:
    _p.use_smooth = True
_me.materials.append(bpy.data.materials["ClayMound"])

# Sky and light: HDRI fills, a warm sun gives the shape
ph_sky(scene, "alps_field", strength=1.0, sun_azimuth=-125, sun_energy=5.0, light_clamp=3.0)
color_grade(scene, exposure=0.25)
quality(scene)
scene.render.engine = "BLENDER_EEVEE"
bpy.ops.wm.save_as_mainfile(filepath=OUT, compress=True)
print("SCENE SAVED", OUT)
