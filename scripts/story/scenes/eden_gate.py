# The way out of Eden: a stone gateway in a garden wall; lush garden behind it, bare dusty ground in front.
#   God and Adam walk out through the arch toward the camera (cameras look +Y at the gate at y = 4).
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy, math, random
from setbase import begin, plane, finish
from setkit import ph_instance, ph_scatter, ph_material
from setbits import tex_mat, arch, box
from humankit import human, CAST

scene = begin(11)
dirt = plane("dirt", 40, (0, -10, 0), tex_mat("dry_ground_01", 3.0), cuts=60, bumps=0.08, noise=3)
lawn = plane("lawn", 40, (0, 24.02, 0.0), ph_material("leafy_grass", scale=40, name="lawn_gate"), cuts=60)
ph_scatter(lawn, "grass_medium_01", 26000, seed=2, lod=1, size=1.8)
ph_scatter(lawn, "flower_gazania", 400, seed=5, lod=1, size=0.9)
ph_scatter(lawn, "dandelion_01", 500, seed=4, lod=1, size=1.0)
ph_scatter(dirt, "grass_medium_02", 900, seed=8, lod=1, size=1.2)

stone = tex_mat("rustic_stone_wall", 2.0)
arch("Gate", (0, 4.0, 0), 2.8, 4.2, 1.2, tex_mat("plastered_stone_wall", 1.6), thick=0.75)
for sx in (-1, 1):  # garden wall either side of the gate
    box(f"wall{sx}", (14, 0.8, 2.6), (sx * (1.4 + 0.75 + 7), 4.0, 0), stone, bevel=0.03)
for i, (x, y) in enumerate([(-5, 9), (4.5, 10), (-9, 14), (8, 15), (1, 17), (-14, 11), (13, 12), (-3, 22), (6, 24)]):
    ph_instance(scene, random.choice(["island_tree_01", "island_tree_02"]), (x, y, 0), rot_z=random.uniform(0, 360),
                scale=random.uniform(1.6, 2.3), lod=1, name=f"tree{i}")
for i in range(10):
    x = random.choice([-1, 1]) * random.uniform(2.5, 9)
    ph_instance(scene, random.choice(["shrub_01", "shrub_02"]), (x, random.uniform(5.2, 7.5), 0), rot_z=random.uniform(0, 360),
                scale=random.uniform(1.5, 2.5), lod=1, name=f"shrub{i}")
for i in range(6):
    ph_instance(scene, random.choice(["namaqualand_boulder_02", "namaqualand_boulder_04"]),
                (random.choice([-1, 1]) * random.uniform(3, 10), random.uniform(-6, 2), 0), rot_z=random.uniform(0, 360),
                scale=random.uniform(0.3, 0.6), lod=1, name=f"rock{i}")

human("God", (-0.45, 7.0), 180, CAST["god"])
human("Adam", (0.45, 7.0), 180, CAST["adam"])
finish(scene, "alps_field", sun_azimuth=-140, sun_energy=5.0, exposure=0.25)
