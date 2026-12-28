# Nazareth: a dusty street between plastered stone houses; crates, barrels, a few trees; a carpenter's
# bench with a hand plane and a plank. God (as Jesus) walks down the street toward the camera.
#   Street runs along +Y from y = -4 to 40, 6 m wide; carpenter's bench at (2.6, 1.2).
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy, math, random
from setbase import begin, plane, finish
from setkit import ph_instance, ph_scatter
from setbits import tex_mat, box, house, inst_box
from humankit import human, CAST

scene = begin(19)
road = plane("road", 60, (0, 18, 0), tex_mat("sandy_gravel_02", 3.0), cuts=60, bumps=0.05, noise=2)
ph_scatter(road, "grass_medium_02", 500, seed=4, lod=2, size=0.8)
walls = [tex_mat("plastered_stone_wall", 2.2), tex_mat("clay_plaster", 2.0), tex_mat("rustic_stone_wall", 1.8, tint=(1.0, 0.93, 0.82))]
y = -6.0
i = 0
while y < 42:
    for side in (-1, 1):
        w = random.uniform(4.5, 7.0)
        d = random.uniform(4.0, 6.0)
        h = random.uniform(2.8, 4.6)
        house(f"house{i}{side}", (side * (3.2 + d / 2), y + w / 2, 0), (d, w, h), random.choice(walls),
              rot_z=90 if side < 0 else -90)
    y += random.uniform(5.0, 7.5)
    i += 1
for k in range(14):  # props along the walls
    side = random.choice([-1, 1])
    yy = random.uniform(-2, 30)
    kind = random.choice(["wooden_crate_01", "Barrel_01", "wooden_crate_01"])
    ph_instance(scene, kind, (side * random.uniform(2.6, 2.95), yy, 0), rot_z=random.uniform(0, 360), scale=1.0, lod=0, name=f"prop{k}")
for k, (x, yy) in enumerate([(-2.6, 12), (2.7, 21), (-2.8, 33)]):
    ph_instance(scene, "searsia_lucida", (x, yy, 0), rot_z=random.uniform(0, 360), scale=1.6, lod=1, name=f"tree{k}")

# carpenter's corner (s18): table, plank, hand plane
table = ph_instance(scene, "WoodenTable_01", (2.0, 1.4, 0), rot_z=0, scale=1.45, lod=0, name="WorkTable")  # 0.55 m table -> workbench height
top = inst_box(table)[1].z
plank = box("Plank", (1.3, 0.22, 0.04), (2.0, 1.4, top), tex_mat("brown_planks_07", 0.8), bevel=0.005)
hp = ph_instance(scene, "hand_plane_no4", (2.0, 1.4, top + 0.04), rot_z=90, scale=1.0, lod=0, name="HandPlane")
print("table top", round(top, 3), "plane box", [tuple(round(c, 2) for c in v) for v in inst_box(hp)])

human("God", (2.0, 1.82), 0, CAST["god"])  # behind the workbench; shots move him
for k, (x, yy, rz) in enumerate([(-2.1, 18, 40), (2.2, 25, -60)]):
    human(f"Villager{k}", (x, yy), rz, CAST["villager"])
finish(scene, "goegap", sun_azimuth=-150, sun_energy=5.0, exposure=0.15)
