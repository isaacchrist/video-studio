# Shared start/finish for set builders (blender -b -P scenes/<set>.py -- <out.blend>).
import bpy, sys, random
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from setkit import ph_sky, color_grade, quality  # noqa: E402


def begin(seed=7):
    random.seed(seed)
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    return bpy.context.scene


def plane(name, size, loc, mat, cuts=40, bumps=0.0, noise=6.0, size_y=None):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=cuts, y_subdivisions=cuts, size=1, location=loc)
    g = bpy.context.object
    g.name = name
    g.scale = (size, size_y or size, 1)
    bpy.ops.object.transform_apply(scale=True)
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


def finish(scene, sky, sun_azimuth=-125, sun_energy=5.0, exposure=0.25, strength=1.0, light_clamp=3.0):
    ph_sky(scene, sky, strength=strength, sun_azimuth=sun_azimuth, sun_energy=sun_energy, light_clamp=light_clamp)
    color_grade(scene, exposure=exposure)
    quality(scene)
    scene["fleshy"] = 1.0
    scene.render.engine = "BLENDER_EEVEE"
    out = sys.argv[sys.argv.index("--") + 1]
    bpy.ops.wm.save_as_mainfile(filepath=out, compress=True)
    print("SCENE SAVED", out)
