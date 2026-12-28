# Garden of Eden set. Run by scripts/story/render_shots.py (or by hand):
#   blender -b --factory-startup -P scripts/story/scenes/garden.py -- <out.blend> <characters.glb>
# Builds the environment in Blender (ground, grass, flowers, stream, background trees, hills,
# sky, sun, halo) and imports the characters + hero tree that forma made.
# Coordinates: Z up, metres. God at (-0.5, 0), clay man at (0.5, 0), hero tree at (1.4, 2.2).
# Cameras are not set here: each shot in story.json brings its own camera move.
import bpy, sys, math, random
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from setkit import material, assign, sphere, limb, revolve, smooth, group, world_sky, sun, color_grade  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:]
OUT, GLB = argv[0], argv[1]
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

M = {
    "bark": material("bark", (0.30, 0.20, 0.12), 0.9),
    "leaf": material("leaf", (0.12, 0.40, 0.08), 0.7),
    "grass": material("grass", (0.13, 0.38, 0.06), 0.85),
    "blade": material("blade", (0.16, 0.48, 0.07), 0.6),
    "water": material("water", (0.12, 0.42, 0.62), 0.04),
    "petal_w": material("petal_w", (0.97, 0.96, 0.93), 0.5),
    "petal_p": material("petal_p", (0.95, 0.40, 0.68), 0.5),
    "hill": material("hill", (0.16, 0.36, 0.12), 0.9),
}


def background_tree(loc, scale):
    parts = [smooth(assign(revolve(scene, "trunk", [(0.001, 0), (0.32, 0), (0.22, 0.4), (0.18, 1.6), (0.14, 2.4), (0.001, 2.4)], 16), M["bark"]), 1)]
    parts.append(limb(scene, "branch", [(0, 0, 1.9), (0.5, 0.1, 2.4), (1.1, 0.2, 2.9)], 0.08, M["bark"]))
    parts.append(limb(scene, "branch", [(0, 0, 2.0), (-0.5, 0.2, 2.5), (-1.0, -0.1, 3.0)], 0.08, M["bark"]))
    for c, s in [((0, 0, 3.3), (1.1, 1.1, 0.85)), ((1.0, 0.2, 3.0), (0.8, 0.8, 0.7)), ((-0.9, 0, 3.1), (0.8, 0.8, 0.7)),
                 ((0.2, -0.8, 3.2), (0.75, 0.75, 0.7)), ((0.5, 0.4, 3.8), (0.7, 0.7, 0.6))]:
        o = sphere("leaves", 1.0, c, s, M["leaf"])
        d = o.modifiers.new("lumpy", "DISPLACE")
        tex = bpy.data.textures.get("leafnoise") or bpy.data.textures.new("leafnoise", "CLOUDS")
        tex.noise_scale = 0.25
        d.texture, d.strength = tex, 0.18
        parts.append(o)
    root = group(scene, "BgTree", parts, loc, random.uniform(0, 360))
    root.scale = (scale,) * 3


# ground with gentle undulation, grass and flowers scattered as instanced hair
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 8, 0))
ground = assign(bpy.context.object, M["grass"])
ground.name = "Ground"
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.subdivide(number_cuts=40)
bpy.ops.object.mode_set(mode="OBJECT")
tex = bpy.data.textures.new("groundnoise", "CLOUDS")
tex.noise_scale = 3
d = ground.modifiers.new("undulate", "DISPLACE")
d.texture, d.strength = tex, 0.2
bpy.ops.mesh.primitive_cone_add(vertices=3, radius1=0.012, depth=0.16, location=(0, 0, -20))
blade = assign(bpy.context.object, M["blade"])
blade.name = "blade"
fw = sphere("flower_w", 0.035, (0, 0, -20), (1, 1, 0.45), M["petal_w"])
fp = sphere("flower_p", 0.035, (0, 0, -20), (1, 1, 0.45), M["petal_p"])
for name, obj, count in [("grass", blade, 45000), ("fw", fw, 700), ("fp", fp, 450)]:
    mod = ground.modifiers.new(name, "PARTICLE_SYSTEM")
    ps = mod.particle_system.settings
    ps.type = "HAIR"
    ps.use_advanced_hair = True
    ps.count = count
    ps.hair_length = 1
    ps.render_type = "OBJECT"
    ps.instance_object = obj
    ps.size_random = 0.6
    ps.use_rotations = True
    ps.rotation_mode = "NOR"
    ps.phase_factor_random = 2.0
    mod.particle_system.seed = random.randint(0, 999)

# stream across the middle ground
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 4.8, 0.08))
water = assign(bpy.context.object, M["water"])
water.name = "Stream"
water.scale = (30, 1.1, 1)
water.rotation_euler = (0, 0, math.radians(-6))

# depth: background trees and hills
for x, y, s in [(-4.5, 9, 1.1), (-7, 13, 1.3), (4.8, 10, 1.0), (8, 15, 1.4), (-1.5, 16, 1.2), (2.5, 18, 1.3), (-3, 6, 0.9)]:
    background_tree((x, y, 0), s)
for x, y, sx, sz in [(-10, 30, 14, 4), (8, 32, 16, 5), (0, 40, 20, 7)]:
    sphere("hill", 1, (x, y, -1), (sx, 6, sz), M["hill"])

# characters + hero tree from forma
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=GLB)
for o in set(bpy.data.objects) - before:
    if o.type == "MESH":
        for p in o.data.polygons:
            p.use_smooth = True

# halo: soft glow behind God (emission fading to transparent at the edge), plus a warm light
halo_mat = bpy.data.materials.new("halo")
halo_mat.use_nodes = True
nt = halo_mat.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
mix = nt.nodes.new("ShaderNodeMixShader")
em = nt.nodes.new("ShaderNodeEmission")
em.inputs["Color"].default_value = (1.0, 0.93, 0.78, 1)
em.inputs["Strength"].default_value = 1.2
tr = nt.nodes.new("ShaderNodeBsdfTransparent")
lw = nt.nodes.new("ShaderNodeLayerWeight")
lw.inputs["Blend"].default_value = 0.65
ramp = nt.nodes.new("ShaderNodeValToRGB")
ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.0, 0.9
nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
nt.links.new(ramp.outputs["Color"], mix.inputs["Fac"])
nt.links.new(em.outputs["Emission"], mix.inputs[1])
nt.links.new(tr.outputs["BSDF"], mix.inputs[2])
nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
if hasattr(halo_mat, "surface_render_method"):
    halo_mat.surface_render_method = "BLENDED"
halo = sphere("halo", 0.38, (-0.62, 0.25, 1.68), mat=halo_mat)
halo.visible_shadow = False
glow = bpy.data.lights.new("HaloLight", "POINT")
glow.energy, glow.color, glow.shadow_soft_size = 25, (1.0, 0.92, 0.78), 0.4
go = bpy.data.objects.new("HaloLight", glow)
scene.collection.objects.link(go)
go.location = (-0.6, 0.45, 1.75)

world_sky(scene, strength=0.3, sun_elev=25, sun_rot=200)
sun(scene, energy=4.0, color=(1.0, 0.92, 0.8), rot=(55, 0, 200))
color_grade(scene)
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print("SCENE SAVED", OUT)
