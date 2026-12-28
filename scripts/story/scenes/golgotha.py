# Golgotha: a bare rocky hill with three crosses; Jesus on the middle one ("Crucified"). Below, the road
# where he carries his cross toward the camera ("God" with "CarryCross"), townspeople behind.
#   Hill centred at (0, 13); crosses at x = -3, 0, 3, y = 13; cameras look +Y.
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy, math, random
from mathutils import Vector
from setbase import begin, plane, finish
from setkit import ph_instance, ph_scatter
from setbits import tex_mat, wood_cross
from humankit import human, CAST
from posekit import aim

scene = begin(23)
ground = tex_mat("dry_ground_01", 3.0)
flat = plane("ground", 70, (0, 10, 0), ground, cuts=80, bumps=0.15, noise=4)
bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1, location=(0, 13, -0.8))
hill = bpy.context.object
hill.name = "hill"
hill.scale = (9, 6, 2.2)
bpy.ops.object.transform_apply(scale=True)
t = bpy.data.textures.new("hill_n", "CLOUDS")
t.noise_scale = 1.5
d = hill.modifiers.new("b", "DISPLACE")
d.texture, d.strength = t, 0.25
for p in hill.data.polygons:
    p.use_smooth = True
hill.data.materials.append(ground)
ph_scatter(flat, "grass_medium_02", 900, seed=3, lod=2, size=0.9)
ph_scatter(hill, "didelta_spinosa", 60, seed=5, lod=1, size=0.8)
placed = 0
while placed < 14:
    a = random.uniform(0, 2 * math.pi)
    r = random.uniform(4, 16)
    x, y = r * math.cos(a), 13 + r * 0.7 * math.sin(a)
    if y < 16 and abs(x) < 5.5:  # keep the road and the view of the crosses clear
        continue
    ph_instance(scene, random.choice(["namaqualand_boulder_02", "namaqualand_boulder_04", "namaqualand_boulder_05", "rock_09"]),
                (x, y, 0), rot_z=random.uniform(0, 360), scale=random.uniform(0.4, 0.9), lod=1, name=f"rock{placed}")
    placed += 1
ph_instance(scene, "dead_tree_trunk", (7.5, 9, 0), rot_z=10, scale=1.3, lod=1, name="deadtree")


def hill_z(x, y):
    u = (x / 9) ** 2 + ((y - 13) / 6) ** 2
    return -0.8 + 2.2 * math.sqrt(max(0.0, 1 - u)) if u < 1 else 0.0


wood = tex_mat("bark_brown_02", 0.6, tint=(0.75, 0.6, 0.45))
for x in (-3, 0, 3):
    wood_cross(f"Cross{x}", (x, 13.1, hill_z(x, 13.1) - 0.3), wood, height=3.6 if x == 0 else 3.2, beam=1.9, w=0.2)

# Jesus on the middle cross: arms along the beam, head bowed a little, feet on the post
cr = human("Crucified", (0, 12.93), 0, CAST["god"], bones={
    "upperarm01.L": (1, 0, 0.18), "upperarm02.L": (1, 0, 0.18), "lowerarm01.L": (1, 0, 0.22), "lowerarm02.L": (1, 0, 0.22),
    "upperarm01.R": (-1, 0, 0.18), "upperarm02.R": (-1, 0, 0.18), "lowerarm01.R": (-1, 0, 0.22), "lowerarm02.R": (-1, 0, 0.22),
    "head": (0.12, -0.35, 1)})
beam_z = hill_z(0, 13.1) - 0.3 + 3.6 * 0.72
shoulder = (cr.matrix_world @ cr.pose.bones["upperarm01.L"].head).z
cr.location.z += beam_z - shoulder + 0.05

# the road below: Jesus carrying the cross toward the camera; the cross rides on his right shoulder
god = human("God", (0, 6.0), 0, CAST["god"])
bpy.context.view_layer.update()
sh = god.matrix_world @ god.pose.bones["upperarm01.R"].head
cross_len = 3.4
meet = sh + Vector((0.06, 0.0, 0.10))              # where post and beam cross, on the shoulder
zdir = Vector((0, -math.cos(math.radians(40)), math.sin(math.radians(40))))  # post points forward-up
foot = meet - zdir * (cross_len * 0.72)
cc = wood_cross("CarryCross", (0, 0, 0), wood, height=cross_len, beam=1.7, w=0.17)
cc.rotation_euler = (math.radians(50), 0, 0)
cc.location = foot
for k, (x, y, rz) in enumerate([(-1.6, 9.0, 10), (1.5, 10.5, -15), (-0.6, 12.0, 0)]):
    human(f"Villager{k}", (x, y), rz, CAST["villager"])
human("Adam", (0.9, 3.0), 180, CAST["adam"])   # watches the crosses (s21), back to the camera
finish(scene, "kloofendal_48d_partly_cloudy_puresky", sun_azimuth=-130, sun_energy=5.0, exposure=0.1)
