"""Shared helpers for story scene builders (run inside Blender).

A scene builder makes a set (ground, sky, light, props, characters) and saves a .blend.
render_shots.py then adds a camera per shot. Keep builders free of cameras.
"""
import bpy, bmesh, math


def material(name, color, rough=0.6, sss=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    if sss and "Subsurface Weight" in b.inputs:
        b.inputs["Subsurface Weight"].default_value = sss
    return m


def assign(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj


def smooth(obj, levels=2):
    for p in obj.data.polygons:
        p.use_smooth = True
    mod = obj.modifiers.new("subsurf", "SUBSURF")
    mod.levels = mod.render_levels = levels
    return obj


def revolve(scene, name, profile, segs=40):
    """Lathe a [(radius, z), ...] profile (bottom to top) into a closed mesh."""
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / segs), r * math.sin(2 * math.pi * i / segs), z)) for i in range(segs)])
    for a, b in zip(rings, rings[1:]):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((a[i], a[j], b[j], b[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    scene.collection.objects.link(obj)
    return obj


def sphere(name, r, loc, scale=(1, 1, 1), mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=32, ring_count=16)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    for p in o.data.polygons:
        p.use_smooth = True
    if mat:
        assign(o, mat)
    return o


def limb(scene, name, pts, r, mat):
    """A round tube along a smooth curve: arms, branches, ropes."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = "AUTO"
    o = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def group(scene, name, objs, loc, rot_z):
    root = bpy.data.objects.new(name, None)
    scene.collection.objects.link(root)
    for o in objs:
        o.parent = root
    root.location = loc
    root.rotation_euler = (0, 0, math.radians(rot_z))
    return root


def world_sky(scene, strength=0.3, sun_elev=25, sun_rot=200):
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = nt.nodes["Background"]
    sky = nt.nodes.new("ShaderNodeTexSky")
    for t in ("NISHITA", "MULTIPLE_SCATTERING", "SINGLE_SCATTERING", "PREETHAM"):
        try:
            sky.sky_type = t
            break
        except TypeError:
            continue
    if hasattr(sky, "sun_elevation"):
        sky.sun_elevation = math.radians(sun_elev)
        sky.sun_rotation = math.radians(sun_rot)
    nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    bg.inputs["Strength"].default_value = strength


def sun(scene, energy=4.0, color=(1, 0.93, 0.82), rot=(55, 0, 200), angle=6):
    s = bpy.data.lights.new("Sun", "SUN")
    s.energy, s.color, s.angle = energy, color, math.radians(angle)
    o = bpy.data.objects.new("Sun", s)
    scene.collection.objects.link(o)
    o.rotation_euler = tuple(math.radians(a) for a in rot)


def color_grade(scene, exposure=-0.1):
    """AgX with the punchiest available look: avoids the washed-out default."""
    vs = scene.view_settings
    vs.view_transform = "AgX"
    for look in ("AgX - Punchy", "Punchy", "AgX - Medium High Contrast", "Medium High Contrast"):
        try:
            vs.look = look
            break
        except TypeError:
            continue
    vs.exposure = exposure


def box(name, size, loc, mat=None, rot_z=0, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    o.rotation_euler = (0, 0, math.radians(rot_z))
    if bevel:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width, m.segments = bevel, 2
    if mat:
        assign(o, mat)
    return o


def ground(name, size, loc, mat, cuts=30, bumps=0.2, noise_scale=3.0):
    """A subdivided plane with gentle noise displacement."""
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
    g = bpy.context.object
    g.name = name
    g.scale = (size[0], size[1], 1)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.subdivide(number_cuts=cuts)
    bpy.ops.object.mode_set(mode="OBJECT")
    if bumps:
        tex = bpy.data.textures.new(f"{name}_noise", "CLOUDS")
        tex.noise_scale = noise_scale
        d = g.modifiers.new("bumps", "DISPLACE")
        d.texture, d.strength = tex, bumps
    return assign(g, mat)


def scatter(target, name, obj, count, seed=1, size_random=0.6):
    """Instance obj over target's surface as hair particles (grass, flowers, pebbles)."""
    mod = target.modifiers.new(name, "PARTICLE_SYSTEM")
    ps = mod.particle_system.settings
    ps.type = "HAIR"
    ps.use_advanced_hair = True
    ps.count = count
    ps.hair_length = 1
    ps.render_type = "OBJECT"
    ps.instance_object = obj
    ps.size_random = size_random
    ps.use_rotations = True
    ps.rotation_mode = "NOR"
    ps.phase_factor_random = 2.0
    mod.particle_system.seed = seed


def rock(name, loc, size, mat, seed=0):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = size
    tex = bpy.data.textures.new(f"{name}_n{seed}", "CLOUDS")
    tex.noise_scale = 0.6
    d = o.modifiers.new("rough", "DISPLACE")
    d.texture, d.strength = tex, 0.35
    return assign(o, mat)


def point_light(name, loc, energy, color=(1, 0.92, 0.8), radius=0.3):
    l = bpy.data.lights.new(name, "POINT")
    l.energy, l.color, l.shadow_soft_size = energy, color, radius
    o = bpy.data.objects.new(name, l)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    return o


def emit_material(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return m


def soft_glow_material(name, color=(1.0, 0.93, 0.78), strength=1.2):
    """Emission that fades to transparent at the silhouette: halos, light shafts."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*color, 1)
    em.inputs["Strength"].default_value = strength
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.65
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[1].position = 0.9
    nt.links.new(lw.outputs["Facing"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["Fac"])
    nt.links.new(em.outputs["Emission"], mix.inputs[1])
    nt.links.new(tr.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    if hasattr(m, "surface_render_method"):
        m.surface_render_method = "BLENDED"
    return m


def checker_material(name, a, b, scale=7.0, rough=0.25):
    m = material(name, a, rough)
    nt = m.node_tree
    ch = nt.nodes.new("ShaderNodeTexChecker")
    ch.inputs["Color1"].default_value = (*a, 1)
    ch.inputs["Color2"].default_value = (*b, 1)
    ch.inputs["Scale"].default_value = scale
    nt.links.new(ch.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return m


# ---- Poly Haven (CC0 scanned assets: real textures, trees, plants, rocks, skies) ----
# Download first: scripts/story/polyhaven.py <id> [...] [--res 2k]. Cached in ~/.local/share/story-assets/polyhaven.
import glob as _glob
from pathlib import Path as _Path

PH = _Path.home() / ".local/share/story-assets/polyhaven"


def _ph_blend(asset_id):
    hits = sorted(_glob.glob(str(PH / asset_id / f"{asset_id}_*.blend")))
    if not hits:
        raise SystemExit(f"Poly Haven asset {asset_id} not downloaded: run scripts/story/polyhaven.py {asset_id}")
    return hits[-1]


def ph_collection(asset_id, lod=0):
    """Append an asset's LOD collection once (kept out of the view layer) and return it, for instancing."""
    key = f"{asset_id}_LOD{lod}"
    if key in bpy.data.collections:
        return bpy.data.collections[key]
    with bpy.data.libraries.load(_ph_blend(asset_id), link=False) as (src, dst):
        names = [c for c in src.collections if c == key] or [c for c in src.collections if c.endswith(f"LOD{lod}")] \
            or [c for c in src.collections if "LOD" not in c] or src.collections[:1]
        dst.collections = names[:1]
    col = dst.collections[0]
    col.name = key
    # Grass and leaf cards are alpha-cut: make EEVEE render them with dithered cutouts
    for o in col.all_objects:
        for s in o.material_slots:
            if s.material:
                _foliage_fix(s.material)
                _small_sss_fix(o, s.material)
    return col


def _small_sss_fix(o, m):
    """EEVEE renders full subsurface scattering on small objects (fruit, ~10 cm) as black: tone it down."""
    if not m.use_nodes or max(o.dimensions) > 0.5:
        return
    for n in m.node_tree.nodes:
        if n.type == "BSDF_PRINCIPLED" and "Subsurface Weight" in n.inputs:
            n.inputs["Subsurface Weight"].default_value = min(n.inputs["Subsurface Weight"].default_value, 0.1)


REPLACE_FOLIAGE_SHADER = False  # tested: Poly Haven's group renders fine once lighting is balanced


def _foliage_fix(m):
    if getattr(m, "_story_fixed", False) or not m.use_nodes:
        return
    nt = m.node_tree
    group = next((n for n in nt.nodes if n.type == "GROUP"), None)
    if hasattr(m, "surface_render_method"):
        m.surface_render_method = "DITHERED"
    if group is None or not REPLACE_FOLIAGE_SHADER:
        return
    ins = {}
    for l in nt.links:
        if l.to_node == group:
            ins[l.to_socket.name.lower()] = l.from_socket
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    if "diffuse" in ins:
        nt.links.new(ins["diffuse"], b.inputs["Base Color"])
    elif "base color" in ins:
        nt.links.new(ins["base color"], b.inputs["Base Color"])
    if "alpha" in ins:
        nt.links.new(ins["alpha"], b.inputs["Alpha"])
    if "rough" in ins:
        nt.links.new(ins["rough"], b.inputs["Roughness"])
    else:
        b.inputs["Roughness"].default_value = 0.6
    if "normal" in ins:
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nt.links.new(ins["normal"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    for k, v in (("Subsurface Weight", 0.25), ("Transmission Weight", 0.15)):
        if k in b.inputs:
            b.inputs[k].default_value = v
    if "Subsurface Radius" in b.inputs:
        b.inputs["Subsurface Radius"].default_value = (0.02, 0.05, 0.01)
    nt.links.new(b.outputs["BSDF"], out.inputs["Surface"])


def ph_instance(scene, asset_id, loc, rot_z=0.0, scale=1.0, lod=0, name=None):
    """Place one copy of a Poly Haven model (tree, rock, shrub)."""
    col = ph_collection(asset_id, lod)
    e = bpy.data.objects.new(name or asset_id, None)
    e.instance_type = "COLLECTION"
    e.instance_collection = col
    e.location = loc
    e.rotation_euler = (0, 0, math.radians(rot_z))
    e.scale = (scale, scale, scale)
    scene.collection.objects.link(e)
    return e


def ph_scatter(target, asset_id, count, seed=1, lod=1, size=1.0, size_random=0.35, density_group=None):
    """Scatter a Poly Haven plant collection (grass clumps, flowers) over target as instanced hair particles."""
    col = ph_collection(asset_id, lod)
    mod = target.modifiers.new(f"{asset_id}_scatter", "PARTICLE_SYSTEM")
    ps = mod.particle_system.settings
    ps.name = f"{asset_id}_scatter"
    ps.type = "HAIR"
    ps.use_advanced_hair = True
    ps.count = count
    ps.hair_length = 1
    ps.render_type = "COLLECTION"
    ps.instance_collection = col
    ps.use_collection_pick_random = True
    ps.particle_size = size
    ps.size_random = size_random
    ps.use_rotations = True
    ps.rotation_mode = "OB_Z"
    ps.phase_factor_random = 2.0
    ps.distribution = "RAND"
    mod.particle_system.seed = seed
    if density_group:
        mod.particle_system.vertex_group_density = density_group
    return mod


def ph_material(asset_id, scale=1.0, displacement=0.0, name=None):
    """A Poly Haven texture's material. scale = how many times it repeats across the object's UV square
    (a 1x1 m scan on a 20 m plane wants scale 20). name gives a separate copy per object size."""
    name = name or asset_id
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    if asset_id not in bpy.data.materials:
        with bpy.data.libraries.load(_ph_blend(asset_id), link=False) as (src, dst):
            dst.materials = [m for m in src.materials if m == asset_id] or src.materials[:1]
        dst.materials[0].name = asset_id
    m = bpy.data.materials[asset_id]
    if name != asset_id:
        m = m.copy()
        m.name = name
    for n in m.node_tree.nodes:
        if n.type == "MAPPING":
            n.inputs["Scale"].default_value = (scale, scale, scale)
        if n.type == "DISPLACEMENT":
            n.inputs["Scale"].default_value = displacement
    return m


def _hdri_sun(img):
    """Direction of the brightest spot (the sun) in an equirectangular image: (azimuth, elevation) in radians."""
    import numpy as np
    w, h = img.size
    px = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    lum = px.reshape(h, w, 4)[:, :, :3].sum(axis=2)
    lum[: h // 2] = 0  # sun is above the horizon (rows count from the bottom)
    row, col = np.unravel_index(int(lum.argmax()), lum.shape)
    u, v = (col + 0.5) / w, (row + 0.5) / h
    return (u - 0.5) * 2 * math.pi, (v - 0.5) * math.pi


def ph_sky(scene, asset_id, strength=1.0, sun_azimuth=-120.0, sun_energy=3.0, light_clamp=3.0, sun_color=(1.0, 0.95, 0.88)):
    """Real sky from a Poly Haven HDRI, turned so its sun sits at sun_azimuth degrees
    (-90 = straight behind a camera that looks along +Y; -120 = behind it and to the left).
    The camera sees the full photo. Light on the set comes from a copy clamped at light_clamp (removes the
    harsh photographed sun, keeps soft sky fill) plus a sun lamp of sun_energy along the photo's sun."""
    hits = sorted(_glob.glob(str(PH / asset_id / "*.hdr")))
    if not hits:
        raise SystemExit(f"Poly Haven HDRI {asset_id} not downloaded: run scripts/story/polyhaven.py {asset_id} --res 4k")
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    img = bpy.data.images.load(hits[-1])
    a_img, elev = _hdri_sun(img)
    a_world = math.pi - a_img  # Blender equirect: image azimuth a is world direction (-cos a, sin a)
    rot = a_world - math.radians(sun_azimuth)
    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value = (0, 0, rot)
    env = nt.nodes.new("ShaderNodeTexEnvironment")
    env.image = img
    nt.links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], env.inputs["Vector"])
    clamp = nt.nodes.new("ShaderNodeMix")
    clamp.data_type, clamp.blend_type, clamp.clamp_result = "RGBA", "DARKEN", False
    clamp.inputs["Factor"].default_value = 1.0
    clamp.inputs[7].default_value = (light_clamp, light_clamp, light_clamp, 1)
    nt.links.new(env.outputs["Color"], clamp.inputs[6])
    lp = nt.nodes.new("ShaderNodeLightPath")
    pick = nt.nodes.new("ShaderNodeMix")
    pick.data_type = "RGBA"
    nt.links.new(lp.outputs["Is Camera Ray"], pick.inputs["Factor"])
    nt.links.new(clamp.outputs[2], pick.inputs[6])
    nt.links.new(env.outputs["Color"], pick.inputs[7])
    nt.links.new(pick.outputs[2], nt.nodes["Background"].inputs["Color"])
    nt.nodes["Background"].inputs["Strength"].default_value = strength
    if hasattr(world, "sun_threshold"):
        world.sun_threshold = 1000.0  # no automatic sun: the lamp below is the sun
    a = math.radians(sun_azimuth)
    if sun_energy:
        sun(scene, energy=sun_energy, color=sun_color, rot=(90 - math.degrees(elev), 0, math.degrees(a) + 90), angle=3.0)
    print(f"ph_sky {asset_id}: sun elevation {math.degrees(elev):.1f} deg, placed at azimuth {sun_azimuth:.0f} deg")
    return math.degrees(elev)


def quality(scene):
    """EEVEE settings for a lifelike look: ray-traced reflections/GI, soft shadows, AgX."""
    e = scene.eevee
    for attr, val in (("use_raytracing", True), ("use_shadows", True), ("shadow_ray_count", 2),
                      ("shadow_step_count", 8), ("use_fast_gi", True), ("fast_gi_method", "GLOBAL_ILLUMINATION"),
                      ("use_gtao", True), ("volumetric_tile_size", "4")):
        if hasattr(e, attr):
            try:
                setattr(e, attr, val)
            except (TypeError, AttributeError):
                pass
    scene.render.film_transparent = False
