# Building blocks for story sets, textured with real scans (Poly Haven) so nothing looks like primitives.
#   wall/box/column/arch/cross/... take a texture id; the texture is projected in metres (no UVs needed).
import bpy, bmesh, math, random
from mathutils import Vector

from setkit import ph_material, PH


def tex_mat(asset_id, metres=1.0, name=None, tint=None, rough=None):
    """A Poly Haven texture projected on any mesh by object coordinates (box mapping), repeating every
    `metres`. tint multiplies the colour (r, g, b)."""
    name = name or f"{asset_id}@{metres:g}" + (f"#{tint}" if tint else "")
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = ph_material(asset_id, scale=1.0, name=name)
    nt = m.node_tree
    tc = next((n for n in nt.nodes if n.type == "TEX_COORD"), None) or nt.nodes.new("ShaderNodeTexCoord")
    mp = next((n for n in nt.nodes if n.type == "MAPPING"), None)
    if mp is None:
        mp = nt.nodes.new("ShaderNodeMapping")
        for n in nt.nodes:
            if n.type == "TEX_IMAGE":
                nt.links.new(mp.outputs["Vector"], n.inputs["Vector"])
    for l in list(mp.inputs["Vector"].links):
        nt.links.remove(l)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    mp.inputs["Scale"].default_value = (1 / metres, 1 / metres, 1 / metres)
    for n in nt.nodes:
        if n.type == "TEX_IMAGE":
            n.projection = "BOX"
            n.projection_blend = 0.25
        if n.type == "DISPLACEMENT":
            n.inputs["Scale"].default_value = 0.0
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf is not None and tint:
        src = bsdf.inputs["Base Color"].links[0].from_socket if bsdf.inputs["Base Color"].links else None
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        if src is not None:
            nt.links.new(src, mix.inputs[6])
        mix.inputs[7].default_value = (*tint, 1)
        nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    if bsdf is not None and rough is not None:
        for l in list(bsdf.inputs["Roughness"].links):
            nt.links.remove(l)
        bsdf.inputs["Roughness"].default_value = rough
    return m


def plain_mat(name, rgb, rough=0.5, metal=0.0, emit=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if emit:
        b.inputs["Emission Color"].default_value = (*rgb, 1)
        b.inputs["Emission Strength"].default_value = emit
    return m


def _link(obj, scene=None):
    (scene or bpy.context.scene).collection.objects.link(obj)
    return obj


def mesh_obj(name, bm, mat=None, smooth=False, scene=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    if mat:
        me.materials.append(mat)
    return _link(bpy.data.objects.new(name, me), scene)


def box(name, size, loc, mat, rot=(0, 0, 0), bevel=0.01):
    """Axis box of size (x, y, z), its base centred on loc (z = bottom)."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], (v.co.z + 0.5) * size[2]))
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES")
    o = mesh_obj(name, bm, mat)
    o.location = loc
    o.rotation_euler = [math.radians(a) for a in rot]
    return o


def cylinder(name, r, h, loc, mat, segs=32, r_top=None, rot=(0, 0, 0), smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=segs, radius1=r, radius2=r if r_top is None else r_top, depth=h)
    for v in bm.verts:
        v.co.z += h / 2
    o = mesh_obj(name, bm, mat, smooth=smooth)
    o.location = loc
    o.rotation_euler = [math.radians(a) for a in rot]
    return o


def column(name, loc, h, r, mat, base_mat=None):
    """Classical column: square plinth, round fluted-looking shaft, capital."""
    base_mat = base_mat or mat
    parts = [box(name + ".plinth", (r * 2.6, r * 2.6, 0.18), loc, base_mat, bevel=0.02),
             cylinder(name + ".base", r * 1.18, 0.12, (loc[0], loc[1], loc[2] + 0.18), mat, r_top=r * 1.02),
             cylinder(name + ".shaft", r, h - 0.6, (loc[0], loc[1], loc[2] + 0.3), mat, r_top=r * 0.88, segs=24),
             cylinder(name + ".neck", r * 0.9, 0.1, (loc[0], loc[1], loc[2] + h - 0.3), mat, r_top=r * 1.2),
             box(name + ".capital", (r * 2.6, r * 2.6, 0.2), (loc[0], loc[1], loc[2] + h - 0.2), base_mat, bevel=0.02)]
    return parts


def arch(name, loc, width, height, depth, mat, rot_z=0, thick=0.6):
    """A stone gateway: two piers and a round arch, opening width x height, rotated about z."""
    bm = bmesh.new()
    half = width / 2
    spring = height - half
    outer = half + thick
    segs = 16
    # front face outline: piers + arch, built as quads between inner and outer curves
    inner_pts, outer_pts = [], []
    for i in range(segs + 1):
        a = math.pi * i / segs
        inner_pts.append((half * math.cos(a), spring + half * math.sin(a)))
        ox, oz = outer * math.cos(a), spring + half * math.sin(a) + thick
        outer_pts.append((max(-outer, min(outer, ox * 1.0)), oz))
    # piers
    o_list = []
    for sx in (-1, 1):
        o_list.append(box(f"{name}.pier{sx}", (thick, depth, spring), (loc[0], loc[1], loc[2]), mat))
        o_list[-1].location = Vector(loc) + Vector((sx * (half + thick / 2), 0, 0))
    # arch ring as a solid
    verts = []
    for (ix, iz), (ox, oz) in zip(inner_pts, outer_pts):
        for y in (-depth / 2, depth / 2):
            verts.append(bm.verts.new((ix, y, iz)))
            verts.append(bm.verts.new((ox, y, oz)))
    bm.verts.ensure_lookup_table()
    for i in range(segs):
        a, b = i * 4, (i + 1) * 4
        # quads: inner surface, outer surface, front, back
        bm.faces.new((verts[a], verts[b], verts[b + 2], verts[a + 2]))
        bm.faces.new((verts[a + 1], verts[a + 3], verts[b + 3], verts[b + 1]))
        bm.faces.new((verts[a], verts[a + 1], verts[b + 1], verts[b]))
        bm.faces.new((verts[a + 2], verts[b + 2], verts[b + 3], verts[a + 3]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    ring = mesh_obj(name + ".arch", bm, mat)
    ring.location = loc
    o_list.append(ring)
    top = box(name + ".top", (width + thick * 2.6, depth * 1.1, 0.35), (loc[0], loc[1], loc[2] + height + thick - 0.1), mat)
    o_list.append(top)
    pivot = bpy.data.objects.new(name, None)
    _link(pivot)
    pivot.location = loc
    for o in o_list:
        mw = o.matrix_world.copy()
        o.parent = pivot
        o.matrix_parent_inverse = pivot.matrix_world.inverted()
    pivot.rotation_euler = (0, 0, math.radians(rot_z))
    return pivot


def wood_cross(name, loc, mat, height=3.2, beam=1.9, w=0.2, rot_z=0, cross_at=0.72):
    """A rough wooden cross; its foot at loc."""
    post = box(name + ".post", (w, w * 0.9, height), (0, 0, 0), mat, bevel=0.015)
    bar = box(name + ".beam", (beam, w * 0.85, w), (0, 0, height * cross_at), mat, bevel=0.015)
    pivot = bpy.data.objects.new(name, None)
    _link(pivot)
    for o in (post, bar):
        o.parent = pivot
    pivot.location = loc
    pivot.rotation_euler = (0, 0, math.radians(rot_z))
    return pivot


def tablet(name, loc, mat, w=0.42, h=0.62, t=0.08, rot_z=0):
    """A stone law tablet with a rounded top."""
    bm = bmesh.new()
    pts = [(-w / 2, 0), (w / 2, 0)]
    for i in range(13):
        a = math.pi * i / 12
        pts.append((w / 2 * math.cos(a), h - w / 2 + w / 2 * math.sin(a)))
    pts = [pts[0], pts[1]] + pts[2:]
    front = [bm.verts.new((x, -t / 2, z)) for x, z in [pts[1]] + pts[2:] + [pts[0]]]
    back = [bm.verts.new((x, t / 2, z)) for x, z in [pts[1]] + pts[2:] + [pts[0]]]
    bm.faces.new(front[::-1])
    bm.faces.new(back)
    n = len(front)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((front[i], front[j], back[j], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.008, segments=2, affect="EDGES")
    o = mesh_obj(name, bm, mat)
    o.location = loc
    o.rotation_euler = (0, 0, math.radians(rot_z))
    return o


def scales(name, loc, brass, wood):
    """Scales of justice on a wooden base: post, beam, two hanging pans with chains (thin rods)."""
    parts = [cylinder(name + ".foot", 0.12, 0.04, loc, wood),
             cylinder(name + ".post", 0.012, 0.55, (loc[0], loc[1], loc[2] + 0.04), brass, segs=12),
             cylinder(name + ".knob", 0.025, 0.04, (loc[0], loc[1], loc[2] + 0.59), brass, segs=12),
             cylinder(name + ".beam", 0.008, 0.5, (loc[0] - 0.25, loc[1], loc[2] + 0.56), brass, segs=8, rot=(0, 90, 0))]
    for sx in (-1, 1):
        x = loc[0] + sx * 0.24
        for k in range(3):
            a = 2 * math.pi * k / 3
            top = Vector((x, loc[1], loc[2] + 0.555))
            bot = Vector((x + 0.06 * math.cos(a), loc[1] + 0.06 * math.sin(a), loc[2] + 0.30))
            d = bot - top
            rod = cylinder(f"{name}.chain{sx}{k}", 0.0025, d.length, top, brass, segs=6)
            rod.rotation_euler = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_euler()
            parts.append(rod)
        pan = cylinder(f"{name}.pan{sx}", 0.075, 0.025, (x, loc[1], loc[2] + 0.28), brass, r_top=0.09)
        parts.append(pan)
    return parts


def gavel(name, loc, wood):
    head = cylinder(name + ".head", 0.03, 0.12, (loc[0] - 0.06, loc[1], loc[2] + 0.03), wood, rot=(0, 90, 0))
    handle = cylinder(name + ".handle", 0.009, 0.22, (loc[0], loc[1] + 0.0, loc[2] + 0.03), wood, rot=(90, 0, 0))
    pivot = bpy.data.objects.new(name, None)
    _link(pivot)
    pivot.location = loc
    for o in (head, handle):
        o.location -= Vector(loc)
        o.parent = pivot
    return pivot


def fire(name, loc, size=0.6, strength=5.0):
    """Flames: a cluster of noise-shaped emissive tongues plus a warm flickering point light."""
    m = bpy.data.materials.get("flame")
    if m is None:
        m = bpy.data.materials.new("flame")
        m.use_nodes = True
        if hasattr(m, "surface_render_method"):
            m.surface_render_method = "BLENDED"
        nt = m.node_tree
        nt.nodes.clear()
        out = nt.nodes.new("ShaderNodeOutputMaterial")
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        nt.links.new(tc.outputs["Generated"], sep.inputs[0])
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 6.0
        noise.inputs["Detail"].default_value = 4.0
        nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
        ramp = nt.nodes.new("ShaderNodeValToRGB")  # height: white-yellow base to orange-red tips
        ramp.color_ramp.elements[0].color = (1.0, 0.62, 0.18, 1)
        ramp.color_ramp.elements[1].position = 1.0
        ramp.color_ramp.elements[1].color = (0.85, 0.12, 0.01, 1)
        nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
        em = nt.nodes.new("ShaderNodeEmission")
        nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
        em.inputs["Strength"].default_value = strength
        alpha = nt.nodes.new("ShaderNodeMath")
        alpha.operation = "MULTIPLY"
        inv = nt.nodes.new("ShaderNodeMath")
        inv.operation = "SUBTRACT"
        inv.inputs[0].default_value = 1.0
        nt.links.new(sep.outputs["Z"], inv.inputs[1])
        nt.links.new(noise.outputs["Fac"], alpha.inputs[0])
        nt.links.new(inv.outputs[0], alpha.inputs[1])
        ramp2 = nt.nodes.new("ShaderNodeMapRange")
        ramp2.inputs["From Min"].default_value = 0.15
        ramp2.inputs["From Max"].default_value = 0.45
        nt.links.new(alpha.outputs[0], ramp2.inputs["Value"])
        tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        mix = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(ramp2.outputs["Result"], mix.inputs[0])
        nt.links.new(tr.outputs[0], mix.inputs[1])
        nt.links.new(em.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs["Surface"])
    rnd = random.Random(hash(name) & 0xFFFF)
    objs = []
    for i in range(9):
        r = size * rnd.uniform(0.12, 0.22)
        h = size * rnd.uniform(0.6, 1.3)
        off = Vector((rnd.uniform(-0.3, 0.3) * size, rnd.uniform(-0.2, 0.2) * size, 0))
        c = cylinder(f"{name}.tongue{i}", r, h, Vector(loc) + off, m, segs=12, r_top=r * 0.05)
        c.visible_shadow = False
        tex = bpy.data.textures.new(f"{name}_n{i}", "CLOUDS")
        tex.noise_scale = 0.25
        sub = c.modifiers.new("sub", "SUBSURF")
        sub.levels = sub.render_levels = 1
        d = c.modifiers.new("lick", "DISPLACE")
        d.texture, d.strength = tex, size * 0.18
        objs.append(c)
    light = bpy.data.lights.new(name + ".light", "POINT")
    light.energy, light.color, light.shadow_soft_size = 120 * size, (1.0, 0.55, 0.2), 0.3
    lo = bpy.data.objects.new(name + ".light", light)
    _link(lo)
    lo.location = Vector(loc) + Vector((0, 0, size * 0.5))
    return objs + [lo]


def house(name, loc, size, wall_mat, roof_mat=None, rot_z=0, door=True, door_mat=None):
    """A plain Mediterranean house: plastered block, flat roof with a parapet, dark door and windows."""
    sx, sy, sz = size
    parts = [box(name + ".body", (sx, sy, sz), (0, 0, 0), wall_mat, bevel=0.03),
             box(name + ".parapet", (sx + 0.1, sy + 0.1, 0.18), (0, 0, sz), roof_mat or wall_mat, bevel=0.02)]
    dark = door_mat or plain_mat("doorway_dark", (0.03, 0.025, 0.02), rough=0.9)
    if door:
        parts.append(box(name + ".door", (0.9, 0.06, 1.9), (sx * 0.15, -sy / 2 - 0.01, 0), dark))
    for i, wx in enumerate((-sx * 0.28, sx * 0.38)):
        if sz > 2.6:
            parts.append(box(f"{name}.win{i}", (0.5, 0.06, 0.6), (wx, -sy / 2 - 0.01, sz * 0.62), dark))
    pivot = bpy.data.objects.new(name, None)
    _link(pivot)
    for o in parts:
        o.parent = pivot
    pivot.location = loc
    pivot.rotation_euler = (0, 0, math.radians(rot_z))
    return pivot


LAMB_OBJ = PH.parent / "lamb/lamb.obj"


def lamb(name, loc, rot_z=0.0, height=0.62, wool=True):
    """The supplied lamb model (no texture came with it): cream skin, a fleece coat of short curly
    fur on the body, pink-grey nose. Feet at loc, facing -Y at rot_z = 0."""
    before = set(bpy.data.objects)
    bpy.ops.wm.obj_import(filepath=str(LAMB_OBJ), up_axis="Z", forward_axis="Y")
    o = [x for x in bpy.data.objects if x not in before][0]
    o.name = name
    bpy.context.view_layer.update()
    bb = [o.matrix_world @ Vector(c) for c in o.bound_box]
    zmin, zmax = min(v.z for v in bb), max(v.z for v in bb)
    s = height / (zmax - zmin)
    me = o.data
    cx = sum(v.x for v in bb) / 8
    cy = sum(v.y for v in bb) / 8
    for v in me.vertices:
        v.co = Vector(((v.co.x - cx) * s, (v.co.y - cy) * s, (v.co.z - zmin) * s))
    o.scale = (1, 1, 1)
    # which end is the head: the highest vertex (ears) sits there
    top = max(me.vertices, key=lambda v: v.co.z).co
    head_sign = 1 if top.y > 0 else -1
    for p in me.polygons:
        p.use_smooth = True
    skin = plain_mat("lamb_skin", (0.80, 0.70, 0.60), rough=0.75)
    if "Subsurface Weight" in skin.node_tree.nodes["Principled BSDF"].inputs:
        skin.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0.15
    me.materials.clear()
    me.materials.append(skin)
    # wool on the body: not the head end, not the lower legs
    ylen = max(abs(v.co.y) for v in me.vertices)
    vg = o.vertex_groups.new(name="wool")
    for v in me.vertices:
        on_body = v.co.z > height * 0.36 and v.co.y * head_sign < ylen * 0.52
        if on_body:
            vg.add([v.index], 1.0, "REPLACE")
    if wool:
        # fleece: a lumpy shell over the body (curly wool as displaced bumps, not strands)
        bm = bmesh.new()
        bm.from_mesh(me)
        dl = bm.verts.layers.deform.verify()
        keep = {v for v in bm.verts if vg.index in v[dl]}
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keep], context="VERTS")
        for v in bm.verts:
            v.co += v.normal * 0.018
        wme = bpy.data.meshes.new(name + ".wool")
        bm.to_mesh(wme)
        bm.free()
        for p in wme.polygons:
            p.use_smooth = True
        w = bpy.data.objects.new(name + ".wool", wme)
        bpy.context.scene.collection.objects.link(w)
        w.parent = o
        sub = w.modifiers.new("sub", "SUBSURF")
        sub.levels = sub.render_levels = 2
        tex = bpy.data.textures.get("fleece") or bpy.data.textures.new("fleece", "VORONOI")
        tex.noise_scale = 0.022
        d = w.modifiers.new("curls", "DISPLACE")
        d.texture, d.strength, d.mid_level = tex, 0.022, 0.0
        tex2 = bpy.data.textures.get("fleece_big") or bpy.data.textures.new("fleece_big", "CLOUDS")
        tex2.noise_scale = 0.06
        d2 = w.modifiers.new("tufts", "DISPLACE")
        d2.texture, d2.strength, d2.mid_level = tex2, 0.03, 0.3
        wm = bpy.data.materials.get("lamb_wool")
        if wm is None:
            wm = bpy.data.materials.new("lamb_wool")
            wm.use_nodes = True
            nt = wm.node_tree
            bsdf = nt.nodes["Principled BSDF"]
            bsdf.inputs["Roughness"].default_value = 0.95
            for k, v in (("Subsurface Weight", 0.25), ("Sheen Weight", 0.6)):
                if k in bsdf.inputs:
                    bsdf.inputs[k].default_value = v
            vor = nt.nodes.new("ShaderNodeTexVoronoi")
            vor.inputs["Scale"].default_value = 140.0
            noise = nt.nodes.new("ShaderNodeTexNoise")
            noise.inputs["Scale"].default_value = 20.0
            ramp = nt.nodes.new("ShaderNodeValToRGB")
            ramp.color_ramp.elements[0].color = (0.55, 0.50, 0.42, 1)
            ramp.color_ramp.elements[1].color = (0.92, 0.89, 0.82, 1)
            ramp.color_ramp.elements[0].position = 0.2
            nt.links.new(vor.outputs["Distance"], ramp.inputs["Fac"])
            nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
            bump = nt.nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = 0.8
            nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
            nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
        wme.materials.append(wm)
    # face it: model's head end -> -Y at rot 0
    o.rotation_euler = (0, 0, math.radians(rot_z) + (0 if head_sign < 0 else math.pi))
    o.location = loc
    return o


def inst_box(inst):
    """World bounding box (lo, hi) of a collection instance or a mesh object."""
    bpy.context.view_layer.update()
    pts = []
    objs = inst.instance_collection.all_objects if inst.instance_type == "COLLECTION" else [inst]
    for o in objs:
        if o.type == "MESH":
            mw = (inst.matrix_world @ o.matrix_world) if inst.instance_type == "COLLECTION" else o.matrix_world
            pts += [mw @ Vector(c) for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi
