# Outside Eden: dry sand, boulders, thorn bushes. A stone altar with wood on it (the lamb lies there,
# later fire); a second, living lamb; Adam. God comes down from the sky here (s16).
#   Altar at (0, 2); cameras look +Y.
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy, math, random
from mathutils import Vector
from setbase import begin, plane, finish
from setkit import ph_instance, ph_scatter
from setbits import tex_mat, box, cylinder, fire, lamb
from humankit import human, CAST

scene = begin(17)
sand = plane("sand", 60, (0, 12, 0), tex_mat("aerial_sand", 4.0), cuts=80, bumps=0.25, noise=5)
ph_scatter(sand, "didelta_spinosa", 160, seed=3, lod=1, size=1.0)
ph_scatter(sand, "grass_medium_02", 700, seed=4, lod=2, size=1.0)
for i in range(16):
    a = random.uniform(math.radians(20), math.radians(160))
    r = random.uniform(5, 22)
    ph_instance(scene, random.choice(["namaqualand_boulder_02", "namaqualand_boulder_04", "namaqualand_boulder_05", "rock_07", "rock_09"]),
                (r * math.cos(a), 2 + r * math.sin(a), 0), rot_z=random.uniform(0, 360), scale=random.uniform(0.5, 1.6), lod=1, name=f"rock{i}")
for i, (x, y, s) in enumerate([(-7, 14, 2.2), (9, 18, 2.6), (-14, 26, 3.0), (4, 30, 2.4), (18, 9, 2.0)]):
    ph_instance(scene, "searsia_lucida", (x, y, 0), rot_z=random.uniform(0, 360), scale=s, lod=1, name=f"bush{i}")
ph_instance(scene, "dead_tree_trunk", (-4.5, 6.5, 0), rot_z=40, scale=1.2, lod=1, name="deadtree")

# the altar: a block of fitted stones with split logs on top
stone = tex_mat("rustic_stone_wall", 0.9, tint=(1.0, 0.92, 0.8))
box("altar", (1.3, 0.85, 0.95), (0, 2.0, 0), stone, bevel=0.04)
bark = tex_mat("bark_brown_02", 0.5)
for i, (x, rz) in enumerate([(-0.3, 8), (0.0, -4), (0.3, 5), (-0.15, 92), (0.18, 88)]):
    z = 0.95 + (0.07 if i < 3 else 0.2)
    h = 1.05 if i < 3 else 0.75
    c = Vector((x if i < 3 else 0.0, 2.0 + (0 if i < 3 else (i - 3.5) * 0.25), z))
    d = Vector((math.sin(math.radians(rz)), -math.cos(math.radians(rz)), 0))  # cylinder axis after the rotation
    cylinder(f"log{i}", 0.065, h, c - d * (h / 2), bark, rot=(90, 0, rz))
FIRE = fire("Fire", (0, 2.0, 1.12), size=1.05)  # big flames, as in the reference
lamb("Lamb", (0.05, 2.0, 1.16), rot_z=80, height=0.55)       # on the wood
lamb("Lamb2", (0.6, -0.4, 0), rot_z=-30, height=0.62)        # alive on the sand (s15)
human("Adam", (0.15, 2.9), 0, CAST["adam"])  # behind the altar, facing the camera
human("God", (0, 10, ), 0, CAST["god"])
bpy.data.objects["God"].location.z = 14.0  # waits in the sky; s16 brings him down
finish(scene, "goegap", sun_azimuth=-135, sun_energy=5.5, exposure=0.15)
