# The court: checkered marble floor, columns, open to the sky; God the judge behind a high wooden bench
# with scales, a gavel and the two stone tablets of the law; Adam in the dock; death waits behind.
#   Bench front at y = 4, judge at (0, 4.8) on a dais; dock at (-2.4, 0.3); cameras look +Y.
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy, math, random
from setbase import begin, plane, finish
from setkit import ph_instance
from setbits import tex_mat, plain_mat, box, column, tablet, scales, gavel
from humankit import human, CAST

scene = begin(13)
floor = plane("floor", 30, (0, 4, 0), tex_mat("checkered_pavement_tiles", 2.4, rough=0.25), cuts=4)
marble = tex_mat("marble_01", 1.5, rough=0.3)
wall = tex_mat("plastered_stone_wall", 2.0, tint=(1.0, 0.95, 0.85))
wood = tex_mat("dark_wooden_planks", 1.2)
brass = plain_mat("brass", (0.8, 0.55, 0.22), rough=0.3, metal=1.0)
stone = tex_mat("rustic_stone_wall", 0.7, tint=(0.9, 0.85, 0.78))

for side in (-1, 1):  # two rows of columns along the hall, a back wall with an upper gallery
    for j, y in enumerate((-2, 1.5, 5, 8.5)):
        column(f"col{side}{j}", (side * 4.6, y, 0), 6.0, 0.32, marble)
box("backwall", (14, 0.6, 7.5), (0, 10.5, 0), wall)
box("frontwall", (14, 0.6, 7.5), (0, -5.3, 0), wall)  # closes the hall so reverse shots (the man in the dock) see the court, not the desert
box("gallery", (14, 1.4, 0.4), (0, 9.6, 4.0), marble)
for side in (-1, 1):
    box(f"sidewall{side}", (0.6, 16, 7.5), (side * 7.0, 3.0, 0), wall)
    box(f"beam{side}", (0.5, 16, 0.6), (side * 4.6, 3.0, 6.0), marble)

box("dais", (5, 2.6, 0.45), (0, 5.2, 0), marble)
box("bench", (3.6, 0.9, 1.35), (0, 4.0, 0), wood, bevel=0.02)
box("bench_top", (3.8, 1.1, 0.08), (0, 4.0, 1.35), wood, bevel=0.01)
scales("Scales", (1.05, 4.05, 1.43), brass, wood)
gavel("Gavel", (-0.55, 3.85, 1.43), wood)
bpy.data.objects["Gavel"].scale = (1.7, 1.7, 1.7)
box("gavel_block", (0.14, 0.14, 0.03), (-0.75, 3.8, 1.43), wood)
tablet("Tablet1", (-0.32, 3.35, 0), stone, rot_z=4)
tablet("Tablet2", (0.18, 3.35, 0), stone, rot_z=-4)
# the dock: low wooden enclosure
for i, (sx, sy, x, y) in enumerate([(1.4, 0.1, 0, -0.6), (1.4, 0.1, 0, 0.6), (0.1, 1.3, -0.7, 0), (0.1, 1.3, 0.7, 0)]):
    box(f"dock{i}", (sx, sy, 1.05), (-2.4 + x, 0.3 + y, 0), wood, bevel=0.01)
for i, (x, y) in enumerate([(-4.2, 7.5), (4.2, 7.5)]):  # benches for onlookers
    box(f"pew{i}", (2.4, 0.5, 0.5), (x * 0.6, y - 9, 0), wood)

human("God", (0, 4.85), 0, CAST["god"])
bpy.data.objects["God"].location.z += 0.45  # on the dais
human("Adam", (-2.4, 0.35), 155, CAST["adam"])  # faces the bench
human("Death", (1.45, 5.5), -10, CAST["death"])
_rim = bpy.data.lights.new("death_rim", "AREA")
_rim.energy, _rim.size, _rim.color = 250, 1.2, (0.75, 0.82, 1.0)
_ro = bpy.data.objects.new("death_rim", _rim)
bpy.context.scene.collection.objects.link(_ro)
_ro.location = (1.6, 6.6, 2.4)
_ro.rotation_euler = (__import__("math").radians(-70), 0, 0)
bpy.data.objects["Death"].location.z += 0.45
finish(scene, "kourion_stadium", sun_azimuth=-120, sun_energy=4.0, exposure=0.2)
