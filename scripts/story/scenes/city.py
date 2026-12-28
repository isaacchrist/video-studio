# Today: a city street (brick and plaster buildings with real window models, sidewalks, lamps, a
# hydrant), a church on a square nearby, and at the far end of the street a stone gate full of light.
#   Street along +Y, road |x| < 4, sidewalks to |x| = 7; gate at y = 52; church at (70, 12) facing -Y.
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import bpy, math, random
from mathutils import Vector
from setbase import begin, plane, finish
from setkit import ph_instance, ph_collection
from setbits import tex_mat, plain_mat, box, cylinder, arch, wood_cross, inst_box
from humankit import human, CAST
from posekit import make_halo

scene = begin(29)
road = plane("road", 8, (0, 24, 0), tex_mat("asphalt_02", 3.0), cuts=4, size_y=70)
line_mat = plain_mat("road_line", (0.75, 0.6, 0.12), rough=0.6)
for k in range(14):  # dashed yellow centre line
    box(f"line{k}", (0.12, 2.0, 0.005), (0, -8 + k * 5, 0), line_mat, bevel=0)
for sx in (-1, 1):
    box(f"walk{sx}", (3, 70, 0.15), (sx * 5.5, 24, 0), tex_mat("concrete_pavement", 1.5), bevel=0.01)
    box(f"curb{sx}", (0.2, 70, 0.16), (sx * 4.05, 24, 0), tex_mat("concrete_pavement", 0.8, tint=(0.8, 0.8, 0.8)), bevel=0.01)
plane("square", 40, (70, 14, 0.0), tex_mat("cobblestone_pavement", 2.0), cuts=4)

# window models from Poly Haven's facade kit
kit = ph_collection("modular_urban_apartments_facade", 0)
WIN = [o for o in kit.all_objects if o.type == "MESH" and "window_centered" in o.name and "_03" not in o.name]
DOOR = plain_mat("shop_glass", (0.02, 0.025, 0.03), rough=0.08)
walls = [tex_mat("brown_brick_02", 2.0), tex_mat("red_brick_03", 2.0), tex_mat("brick_wall_04", 2.0), tex_mat("beige_wall_001", 2.5)]
trim = tex_mat("concrete_pavement", 1.0, tint=(0.9, 0.88, 0.85))


def window(src, at, rot_z):
    o = bpy.data.objects.new(src.name + "_c", src.data)
    scene.collection.objects.link(o)
    lo = Vector(src.bound_box[0])
    hi = Vector(src.bound_box[6])
    c = (lo + hi) / 2
    o.rotation_euler = (0, 0, math.radians(rot_z))
    o.location = Vector(at) - (o.rotation_euler.to_matrix() @ Vector((c.x, hi.y - 0.12, c.z)))  # back of the window 12 cm into the wall, front facing the street
    return o


y = -10.0
k = 0
while y < 50:
    for sx in (-1, 1):
        w = random.uniform(7, 11)
        h = random.uniform(10, 16)
        face_x = sx * 7.0
        box(f"bldg{k}{sx}", (9, w, h), (face_x + sx * 4.5, y + w / 2, 0), random.choice(walls), bevel=0.02)
        box(f"cornice{k}{sx}", (0.5, w, 0.45), (face_x + sx * 0.1, y + w / 2, h - 0.45), trim, bevel=0.02)
        box(f"shop{k}{sx}", (0.1, w * 0.7, 2.6), (face_x - sx * 0.02, y + w / 2, 0.15), DOOR, bevel=0)
        rz = 90 if sx < 0 else -90
        src = random.choice(WIN)
        nx = max(1, int(w // 2.8))
        for fl in range(int((h - 3.6) // 3.1)):
            for j in range(nx):
                yy = y + (j + 0.5) * w / nx
                window(src, (face_x - sx * 0.01, yy, 4.4 + fl * 3.1), rz)
    y += w
    k += 1
for k in range(6):
    for sx in (-1, 1):
        ph_instance(scene, "street_lamp_01", (sx * 4.5, -4 + k * 10, 0.15), rot_z=90 if sx < 0 else -90, scale=1.1, lod=0, name=f"lamp{k}{sx}")
ph_instance(scene, "fire_hydrant", (4.6, 3.5, 0.15), rot_z=-90, lod=0, name="hydrant")
ph_instance(scene, "metal_trash_can", (-4.7, 6, 0.15), rot_z=90, lod=0, name="bin")

# the gate at the end of the street, light pouring through
arch("HeavenGate", (0, 52, 0), 4.0, 6.5, 1.4, tex_mat("plastered_stone_wall", 2.0, tint=(1.0, 0.97, 0.9)), thick=1.0)
for sx in (-1, 1):
    g = ph_instance(scene, "large_iron_gate", (sx * 2.2, 52.6, 0), rot_z=sx * 70, scale=1.0, lod=0, name=f"irongate{sx}")
glow = make_halo(scene, size=9.0, strength=9.0, color=(1.0, 0.96, 0.88))
glow.name = "GateGlow"
glow.location = (0, 54, 3.2)
glow.rotation_euler = (math.radians(90), 0, 0)
gl = bpy.data.lights.new("GateLight", "AREA")
gl.energy, gl.size, gl.color = 6000, 4.0, (1.0, 0.95, 0.85)
glo = bpy.data.objects.new("GateLight", gl)
scene.collection.objects.link(glo)
glo.location = (0, 55, 3.5)
glo.rotation_euler = (math.radians(-90), 0, 0)

# the church on its square: white stone nave, tower, spire, cross on top
cw = tex_mat("castle_brick_02_white", 1.6)
roof = tex_mat("grey_roof_01", 1.5)
cx, cy = 70.0, 16.0
box("church_nave", (9, 16, 7), (cx, cy + 8, 0), cw, bevel=0.03)
import bmesh as _bm
_b = _bm.new()
_v = [_b.verts.new(p) for p in [(-4.8, -0.3, 0), (4.8, -0.3, 0), (0, -0.3, 3.6), (-4.8, 16.3, 0), (4.8, 16.3, 0), (0, 16.3, 3.6)]]
for f in [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]:
    _b.faces.new([_v[i] for i in f])
_bm.ops.recalc_face_normals(_b, faces=_b.faces[:])
_me = bpy.data.meshes.new("church_roof")
_b.to_mesh(_me)
_b.free()
nave_roof = bpy.data.objects.new("church_roof", _me)
scene.collection.objects.link(nave_roof)
nave_roof.location = (cx, cy, 7.0)
_me.materials.append(roof)
box("church_tower", (3.6, 3.6, 13.5), (cx, cy - 1.2, 0), cw, bevel=0.03)
box("church_belfry", (3.9, 3.9, 0.5), (cx, cy - 1.2, 13.5), cw, bevel=0.03)
box("church_door", (1.8, 0.1, 3.0), (cx, cy - 3.02, 0), plain_mat("church_door_wood", (0.12, 0.06, 0.03), rough=0.6), bevel=0.01)
box("church_window", (1.0, 0.1, 1.8), (cx, cy - 3.02, 8.5), DOOR, bevel=0.01)
spire = cylinder("church_spire", 2.4, 8.0, (cx, cy - 1.2, 14.0), roof, segs=4, r_top=0.05, smooth=False)
spire.rotation_euler = (0, 0, math.radians(45))
metal = plain_mat("cross_metal", (0.25, 0.2, 0.12), rough=0.35, metal=0.8)
wood_cross("ChurchCross", (cx, cy - 1.2, 21.8), metal, height=2.4, beam=1.4, w=0.16, cross_at=0.7)

# fog for "he dies" (hidden in other shots)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 30, 6))
fog = bpy.context.object
fog.name = "Fog"
fog.scale = (30, 80, 12)
fm = bpy.data.materials.new("fog")
fm.use_nodes = True
fnt = fm.node_tree
fnt.nodes.remove(fnt.nodes["Principled BSDF"])
vol = fnt.nodes.new("ShaderNodeVolumePrincipled")
vol.inputs["Density"].default_value = 0.035
vol.inputs["Color"].default_value = (0.8, 0.82, 0.85, 1)
fnt.links.new(vol.outputs[0], fnt.nodes["Material Output"].inputs["Volume"])
fog.data.materials.append(fm)

human("Man", (1.0, 4.0), 0, CAST["modern"])
human("God", (-1.2, 1.5), -150, CAST["god"])
finish(scene, "german_town_street", sun_azimuth=-120, sun_energy=4.0, exposure=0.1)
