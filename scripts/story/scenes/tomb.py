# The garden tomb at dusk: a rock face with a cut doorway, a round stone rolled across it, rocks and dry
# bushes around, a torch by the door. Jesus waits inside (s25 rolls the stone aside and he walks out).
#   Door centre at (0, 3.0); the stone (axis along y, faces y = 2.05..2.45) stands in front; cameras look +Y.
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy, math, random
from setbase import begin, plane, finish
from setkit import ph_instance, ph_scatter
from setbits import tex_mat, plain_mat, box, cylinder
from humankit import human, CAST

scene = begin(31)
ground = plane("ground", 50, (0, 8, 0), tex_mat("dry_ground_01", 3.0, tint=(0.9, 0.8, 0.7)), cuts=60, bumps=0.12, noise=3)
ph_scatter(ground, "didelta_spinosa", 120, seed=3, lod=1, size=0.9)
ph_scatter(ground, "grass_medium_02", 500, seed=4, lod=2, size=1.0)
rock = tex_mat("cliff_side", 3.0, tint=(1.0, 0.85, 0.7))

# rock face: a big lumpy block with a doorway cut through its front
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 6.0, 2.4))
face = bpy.context.object
face.name = "tombrock"
face.scale = (14, 6, 5.6)
bpy.ops.object.transform_apply(scale=True)
sub = face.modifiers.new("sub", "SUBSURF")
sub.subdivision_type, sub.levels, sub.render_levels = "SIMPLE", 5, 5
t = bpy.data.textures.new("rock_n", "CLOUDS")
t.noise_scale = 1.2
d = face.modifiers.new("lumps", "DISPLACE")
d.texture, d.strength = t, 0.35
bpy.context.view_layer.objects.active = face
for m in ("sub", "lumps"):  # bake the lumps in: the fast render settings cap subdivision, which flattened them
    bpy.ops.object.modifier_apply(modifier=m)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 3.7, 1.05))
cut = bpy.context.object
cut.name = "doorcut"
cut.scale = (1.5, 4.0, 2.1)
bpy.ops.object.transform_apply(scale=True)
cut2 = cylinder("doorcut_top", 0.75, 4.0, (0, 1.7, 2.1), plain_mat("x", (1, 1, 1)), rot=(-90, 0, 0))
for c in (cut, cut2):
    b = face.modifiers.new("door", "BOOLEAN")
    b.operation, b.object, b.solver = "DIFFERENCE", c, "EXACT"
    c.hide_render = c.hide_viewport = True
face.data.materials.append(rock)
for p in face.data.polygons:
    p.use_smooth = True
box("tomb_inside", (3, 0.3, 3), (0, 5.6, 0), plain_mat("tomb_dark", (0.05, 0.04, 0.035), rough=0.9))
stone = cylinder("Stone", 1.25, 0.4, (0, 2.45, 1.25), tex_mat("cliff_side", 2.5, tint=(1.0, 0.86, 0.7)), segs=48, rot=(90, 0, 0))
bev = stone.modifiers.new("bev", "BEVEL")
bev.width, bev.segments = 0.06, 3
box("groove", (4.6, 0.6, 0.12), (1.2, 2.25, -0.06), rock, bevel=0.02)
for i in range(10):
    a = random.uniform(0, math.pi)
    ph_instance(scene, random.choice(["namaqualand_boulder_02", "namaqualand_boulder_04", "rock_07"]),
                (random.choice([-1, 1]) * random.uniform(2.5, 9), random.uniform(-3, 3), 0), rot_z=random.uniform(0, 360),
                scale=random.uniform(0.4, 1.1), lod=1, name=f"rock{i}")
for i, (x, y) in enumerate([(-6, 1.5), (5.5, 0.5), (8, 4)]):
    ph_instance(scene, "searsia_lucida", (x, y, 0), rot_z=random.uniform(0, 360), scale=1.4, lod=1, name=f"bush{i}")
# torch on a pole by the door
cylinder("torch_pole", 0.03, 1.7, (-1.7, 2.6, 0), tex_mat("bark_brown_02", 0.3))
tl = bpy.data.lights.new("torch", "POINT")
tl.energy, tl.color, tl.shadow_soft_size = 180, (1.0, 0.55, 0.2), 0.15
to = bpy.data.objects.new("torch", tl)
scene.collection.objects.link(to)
to.location = (-1.7, 2.6, 1.85)
flame = cylinder("torch_flame", 0.05, 0.22, (-1.7, 2.6, 1.7), plain_mat("torch_fire", (1.0, 0.5, 0.12), emit=25.0), segs=10, r_top=0.005)
# light inside the tomb for the walk out
il = bpy.data.lights.new("TombLight", "POINT")
il.energy, il.color = 120, (1.0, 0.95, 0.85)
ilo = bpy.data.objects.new("TombLight", il)
scene.collection.objects.link(ilo)
ilo.location = (0, 4.6, 1.8)
human("God", (0, 4.4), 0, CAST["god"])
finish(scene, "qwantani_dusk_2", sun_azimuth=-160, sun_energy=3.0, exposure=0.15)
